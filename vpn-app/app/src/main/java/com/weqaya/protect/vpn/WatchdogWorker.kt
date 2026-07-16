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
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import kotlinx.coroutines.flow.first
import java.util.concurrent.TimeUnit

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
) : CoroutineWorker(context, params) {

    companion object {
        private const val NAME = "weqaya-watchdog"

        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<WatchdogWorker>(15, TimeUnit.MINUTES)
                .setConstraints(
                    // Restarting the tunnel with no network would just fail and
                    // burn a wake-up.
                    Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build(),
                )
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                NAME,
                // KEEP, not UPDATE: replacing the request on every app open would
                // reset its 15-minute clock and the watchdog would never fire.
                ExistingPeriodicWorkPolicy.KEEP,
                request,
            )
        }

        fun cancel(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(NAME)
        }
    }

    override suspend fun doWork(): Result {
        // "Should be on" is inferred from the persisted start time, which only
        // exists while the user intends protection to be running. A user who
        // turned it off has no start time, so this can never fight them and turn
        // it back on — which would be a far worse bug than a missed restart.
        val shouldBeOn = store.protectionSince.first() != null
        if (!shouldBeOn) return Result.success()

        // Already running: nothing to do. The service is idempotent about
        // ACTION_START, but checking keeps the log honest.
        if (controller.state.value is ProtectionState.On) return Result.success()

        // Consent may have been revoked while we were dead. Restarting without
        // it would silently fail; the user has to be asked, and only an Activity
        // can ask. Their notification about the stop is what brings them back.
        if (!controller.hasConsent()) return Result.success()

        if (profiles.selectedProfile.first() == null) return Result.success()

        controller.start()
        return Result.success()
    }
}
