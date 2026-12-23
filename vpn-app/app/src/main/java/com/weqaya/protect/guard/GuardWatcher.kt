package com.weqaya.protect.guard

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.PowerManager
import android.os.SystemClock
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.vpn.Notifications
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.isActive
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The guard: notices when a system screen that would stop protection comes to the
 * front, leaves it, and explains with [GuardOverlay].
 *
 * Leaving comes first. Android hides other apps' windows while its Settings are in
 * front, so a card drawn over them is never seen and stops nothing; once the home
 * screen is back the card shows.
 *
 * Built on "usage access" (which screen is in front) and "display over other apps"
 * (the card, and permission to open the home screen), both switched on by the user.
 * No accessibility service: Play Protect blocks web-downloaded apps that declare one.
 *
 * Website build only ([BuildConfig.HARD_LOCK]). Runs inside the protection service,
 * and keeps running there while a lost tunnel is being brought back.
 */
@Singleton
class GuardWatcher @Inject constructor(
    @ApplicationContext private val context: Context,
    private val guard: Guard,
    private val overlay: GuardOverlay,
    private val controller: ProtectionController,
    private val store: WeqayaStore,
    private val notifications: Notifications,
) {
    private companion object {
        const val TICK_MS = 700L
        const val FAST_TICK_MS = 250L
        /** Events can be reported a little late: read this far back again. */
        const val OVERLAP_MS = 4_000L
        const val FIRST_LOOK_MS = 10 * 60_000L
        /** After locking, time to press Home before it could lock again. */
        const val RELOCK_AFTER_MS = 2_000L
        const val LEAVE_TRIES = 15
        const val REMIND_MS = 2 * 60_000L
        /** A page still "open" after this many answers is a close that was never reported. */
        const val MAX_ANSWERS = 20
    }

    private val screens = VisibleScreens()
    private var lastLook = 0L
    private var lockedAt = 0L
    private val locks = LockBudget()
    private var remindedAt = 0L
    /** The screen last answered, and how many times in a row. */
    private var answered: VisibleScreens.Screen? = null
    private var answers = 0

    /** Tries left to leave the admin page behind the lock screen. */
    private var leave = 0

    suspend fun run() {
        if (!BuildConfig.HARD_LOCK) return
        VpnLog.i("guard watcher started")
        screens.clear()
        lastLook = 0L
        while (currentCoroutineContext().isActive) {
            try {
                tick()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                VpnLog.w("guard tick failed", e)
            }
            delay(if (screens.all().any { GuardRules.isSensitive(it.pkg) }) FAST_TICK_MS else TICK_MS)
        }
    }

    private suspend fun tick() {
        if (!guard.locked) return
        if (leave > 0) {
            // Behind the lock screen the admin page is paused, so leaving works again.
            overlay.goHome()
            look()
            leave = if (screens.all().any { GuardRules.isAdminPage(it.cls) }) leave - 1 else 0
        }
        if (context.getSystemService(PowerManager::class.java)?.isInteractive != true) return

        val seeing = guard.hasUsageAccess()
        if (seeing) look()
        watchOwnSwitches(seeing)
        if (!seeing) return

        // Always-on is set: its page has nothing left to offer but turning it off.
        if (guard.setupAllowed(Guard.SetupScreen.Vpn)) {
            controller.refreshAlwaysOn()
            if (controller.alwaysOn.value == true) guard.endSetup(Guard.SetupScreen.Vpn)
        }

        val admin = guard.isAdminActive()
        for (screen in screens.all()) {
            if (screen.pkg == context.packageName) continue
            // Never send someone home forever over a page that isn't there.
            if (screen == answered && answers >= MAX_ANSWERS) continue
            when (GuardRules.judge(screen.pkg, screen.cls, admin, guard::setupAllowed)) {
                GuardRules.Verdict.None -> continue
                GuardRules.Verdict.Block -> {
                    overlay.showBlock()
                    overlay.goHome()
                }
                GuardRules.Verdict.Bypass -> {
                    overlay.showBypassApp()
                    overlay.goHome()
                }
                GuardRules.Verdict.LockScreen -> {
                    val now = SystemClock.elapsedRealtime()
                    if (now - lockedAt < RELOCK_AFTER_MS || !locks.allow(now)) return
                    guard.lockScreen()
                    lockedAt = SystemClock.elapsedRealtime()
                    leave = LEAVE_TRIES
                }
            }
            answers = if (screen == answered) answers + 1 else 1
            answered = screen
            VpnLog.i("guard: answered ${screen.cls}")
            return
        }
    }

    private val home: String? by lazy {
        context.packageManager.resolveActivity(
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME),
            PackageManager.MATCH_DEFAULT_ONLY,
        )?.activityInfo?.packageName
    }

    private fun look() {
        val usm = context.getSystemService(UsageStatsManager::class.java) ?: return
        val now = System.currentTimeMillis()
        // The clock was moved back: what we remember no longer lines up.
        if (lastLook > now) {
            screens.clear()
            lastLook = 0L
        }
        val from = if (lastLook == 0L) now - FIRST_LOOK_MS else lastLook - OVERLAP_MS
        val events = usm.queryEvents(from, now) ?: return
        val fresh = if (lastLook == 0L) from else lastLook
        lastLook = now
        val event = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val pkg = event.packageName ?: continue
            val cls = event.className ?: continue
            @Suppress("DEPRECATION")
            when (event.eventType) {
                UsageEvents.Event.MOVE_TO_FOREGROUND -> {
                    // The home screen covers everything, reported closed or not.
                    if (pkg == home) screens.clear()
                    screens.resumed(pkg, cls)
                    // Opened again: it is really there.
                    if (event.timeStamp > fresh && VisibleScreens.Screen(pkg, cls) == answered) answers = 0
                }
                UsageEvents.Event.MOVE_TO_BACKGROUND -> screens.paused(pkg, cls)
            }
        }
    }

    /**
     * The guard's own switches can be turned off from a page it can't recognise, so
     * notice that instead, and ask for them back until they return.
     */
    private suspend fun watchOwnSwitches(seeing: Boolean) {
        val whole = seeing && guard.canDrawOverlays()
        if (whole) {
            if (!store.guardArmed.first()) store.setGuardArmed(true)
            remindedAt = 0L
            return
        }
        if (!store.guardArmed.first() || !guard.mayInterrupt()) return
        // The admin page suspends "display over apps" while it is open.
        if (seeing && screens.all().any { GuardRules.isAdminPage(it.cls) }) return
        val now = SystemClock.elapsedRealtime()
        if (remindedAt != 0L && now - remindedAt < REMIND_MS) return
        remindedAt = now
        VpnLog.w("guard: its own switches were turned off")
        notifications.guardOff()
        overlay.showGuardOff()
    }
}
