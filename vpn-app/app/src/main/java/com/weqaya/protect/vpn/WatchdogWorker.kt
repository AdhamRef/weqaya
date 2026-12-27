package com.weqaya.protect.vpn

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.fridayDue
import com.weqaya.protect.domain.model.weeklyCheckDue
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import kotlinx.coroutines.flow.first
import java.util.Calendar
import java.util.concurrent.TimeUnit

private const val DAY_MS = 24L * 60 * 60 * 1000

/** Pure, so it's tested. A clock moved back counts as due, or it could be silenced for good. */
internal fun setupReminderDue(last: Long?, now: Long, hour: Int): Boolean =
    last != null && hour in 9..21 && (now - last >= DAY_MS || now < last)

/**
 * Whether to ask the server for an answer. While protection runs its heartbeat asks.
 * When it is down nothing else does, and the team may have released this phone.
 */
internal fun shouldAskForAnswer(requestOpen: Boolean, locked: Boolean, running: Boolean): Boolean =
    requestOpen || locked && !running

/**
 * Brings protection back after the system kills it.
 *
 * This exists because of the phones this app was written for. Infinix, Tecno,
 * Oppo, Redmi and Realme ROMs aggressively kill background services, and when
 * they do it there is no callback, no `onDestroy`, and no chance to report the
 * stop — the process is simply gone. START_STICKY recovers most of those, but
 * not all: some vendors' "app freeze" survives it.
 *
 * So we ask WorkManager — a system component those ROMs *do* respect, because
 * it's what the platform itself schedules — to check in periodically and restart
 * the tunnel if it should be up and isn't. It's the only mechanism available
 * that outlives us.
 *
 * 15 minutes is WorkManager's floor, not a choice.
 */
@HiltWorker
class WatchdogWorker @AssistedInject constructor(
    @Assisted context: Context,
    @Assisted params: WorkerParameters,
    private val controller: ProtectionController,
    private val profiles: ProfileRepository,
    private val store: WeqayaStore,
    private val guard: com.weqaya.protect.guard.Guard,
    private val requests: com.weqaya.protect.guard.RequestCenter,
    private val openSteps: com.weqaya.protect.guard.OpenSteps,
    private val notifications: Notifications,
    private val system: SystemProtection,
) : CoroutineWorker(context, params) {

    companion object {
        private const val NAME = "weqaya-watchdog"

        /**
         * Arm the watchdog.
         *
         * Guarded, and the guard is not theoretical: this runs on the very next
         * line after protection is started from the UI, and
         * `WorkManager.getInstance` throws `IllegalStateException` if WorkManager
         * failed to initialise — which is possible here because the manifest
         * removes its default initialiser so Hilt can supply the worker factory.
         * Unguarded, that throw arrived a heartbeat after the user tapped Enable
         * and killed the process, taking the tunnel down with it (the service
         * shares the app's process). The symptom is exactly "it turns on, then the
         * app closes and protection goes off".
         *
         * A missing watchdog costs us automatic recovery. A crash costs us the
         * user.
         */
        fun schedule(context: Context) {
            try {
                val request = PeriodicWorkRequestBuilder<WatchdogWorker>(15, TimeUnit.MINUTES)
                    .setConstraints(
                        // Restarting the tunnel with no network would just fail and
                        // burn a wake-up.
                        Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build(),
                    )
                    .build()

                WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                    NAME,
                    // KEEP, not UPDATE: replacing the request on every app open
                    // would reset its 15-minute clock and it would never fire.
                    ExistingPeriodicWorkPolicy.KEEP,
                    request,
                )
            } catch (e: Exception) {
                VpnLog.e("could not schedule the watchdog", e)
            }
        }

        fun cancel(context: Context) {
            try {
                WorkManager.getInstance(context).cancelUniqueWork(NAME)
            } catch (e: Exception) {
                VpnLog.e("could not cancel the watchdog", e)
            }
        }
    }

    override suspend fun doWork(): Result = try {
        // First: a release must land before anything below reminds or restarts.
        val running = controller.state.value is ProtectionState.On
        if (shouldAskForAnswer(store.reviewOpen.first(), store.lockedNow(), running)) requests.sync()
        remindSetup()
        weeklyCheck()
        fridayGreeting()
        restartIfNeeded()
    } catch (e: Exception) {
        // A watchdog that crashes is worse than no watchdog: WorkManager backs
        // the job off exponentially on failure, so one throw can push the next
        // check hours out. Swallow, log, and let the next tick try again.
        VpnLog.e("watchdog failed", e)
        Result.success()
    }

    /**
     * Once a day, in the daytime, while the app can still be removed or its protection
     * stopped from Settings. The first comes a day after protection starts: opening the
     * app already leads to these steps.
     */
    private suspend fun remindSetup() {
        if (!BuildConfig.HARD_LOCK || !store.lockedNow() || store.protectionSince.first() == null) return
        if (guard.isAdminActive() && (guard.isGuardEnabled() || !guard.guardOffered())) return
        val now = System.currentTimeMillis()
        if (!setupReminderDue(store.setupRemindedAt(), now, Calendar.getInstance().get(Calendar.HOUR_OF_DAY))) {
            if (store.setupRemindedAt() == null) store.setSetupRemindedAt(now)
            return
        }
        store.setSetupRemindedAt(now)
        notifications.finishSetup()
    }

    /** One calm line a week: how many days protection ran, and whether a step is left. */
    private suspend fun weeklyCheck() {
        if (store.protectionSince.first() == null) return
        val days = store.protectedDays.first() ?: return
        val now = System.currentTimeMillis()
        val last = store.weeklyCheckAt()
        if (last == null) return store.setWeeklyCheckAt(now)
        // An old figure would call a phone that was offline unprotected.
        if (now - (store.lastSyncAt.first() ?: 0L) > DAY_MS) return
        if (!weeklyCheckDue(last, now, Calendar.getInstance().get(Calendar.HOUR_OF_DAY))) return
        store.setWeeklyCheckAt(now)
        val nativeDns = (controller.state.value as? ProtectionState.On)?.native == true
        notifications.weekly(days.week, stepLeft = openSteps.now(nativeDns).any { it != "battery" })
    }

    private suspend fun fridayGreeting() {
        if (store.protectionSince.first() == null) return
        val now = System.currentTimeMillis()
        val today = Calendar.getInstance()
        val friday = today.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY
        if (!fridayDue(store.fridayAt(), now, friday, today.get(Calendar.HOUR_OF_DAY))) return
        store.setFridayAt(now)
        notifications.friday()
    }

    private suspend fun restartIfNeeded(): Result {
        // "Should be on" is inferred from the persisted start time, which only
        // exists while the user intends protection to be running. A user who
        // turned it off has no start time, so this can never fight them and turn
        // it back on — which would be a far worse bug than a missed restart.
        //
        // The commitment lock overrides that: a locked device must come back even
        // if something (a revoke, an odd shutdown path) cleared the start time,
        // because the user has asked us, in advance, to refuse to let it stay off.
        val shouldBeOn = store.shouldBeOn()
        if (!shouldBeOn) return Result.success()

        // No VPN permission to be had here: the phone's own setting is looked at instead.
        if (system.check()) {
            system.beat()
            return Result.success()
        }

        // Already running: nothing to do. The service is idempotent about
        // ACTION_START, but checking keeps the log honest.
        if (controller.state.value is ProtectionState.On) return Result.success()

        // Consent may have been revoked while we were dead. Restarting without
        // it would silently fail; the user has to be asked, and only an Activity
        // can ask. Their notification about the stop is what brings them back.
        if (!controller.hasConsent()) {
            VpnLog.w("watchdog: protection should be on but consent is gone")
            // Committed: put the app in front so it can ask again. Android
            // allows this while the guard is running; otherwise it's a no-op
            // and the "protection stopped" notification is the fallback.
            if (store.lockedNow()) guard.reopenApp()
            return Result.success()
        }

        if (profiles.selectedProfile.first() == null) return Result.success()

        VpnLog.i("watchdog: protection is down — restarting")
        if (!controller.start()) {
            // Android 12+ refuses a background foreground-service start unless the
            // app is exempt from battery optimisation. That exemption is therefore
            // not cosmetic: without it this line fails every time and the watchdog
            // — the only recovery path on ROMs that defeat START_STICKY — can never
            // do its job. The home screen prompts for it for exactly this reason.
            VpnLog.w("watchdog: start refused, likely no battery-optimisation exemption")
        }
        return Result.success()
    }
}
