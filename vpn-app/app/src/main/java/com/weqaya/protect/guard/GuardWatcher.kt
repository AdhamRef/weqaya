package com.weqaya.protect.guard

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.PowerManager
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The guard: notices when a system screen that would stop protection comes to
 * the front, and covers it with [GuardOverlay].
 *
 * Built on "usage access" (which screen is in front) and "display over other
 * apps" (the cover), both switched on by the user. Deliberately NOT an
 * accessibility service: Google Play Protect blocks installing any app from
 * the web that declares one.
 *
 * Screens are recognised by their Activity class, which the system reports.
 * That identifies the device-admin screen exactly — the one step between the
 * user and uninstalling — and the guard's own permission pages. Pages Android
 * hosts inside a generic container can't be told apart, and are left alone
 * rather than blocking every Settings page.
 *
 * Runs inside the protection service, which is always alive while protected.
 */
@Singleton
class GuardWatcher @Inject constructor(
    @ApplicationContext private val context: Context,
    private val guard: Guard,
    private val overlay: GuardOverlay,
    private val controller: ProtectionController,
) {
    private companion object {
        const val TICK_MS = 700L
        const val LOOKBACK_MS = 4_000L
    }

    suspend fun run() {
        VpnLog.i("guard watcher started")
        while (currentCoroutineContext().isActive) {
            try {
                tick()
            } catch (e: Exception) {
                VpnLog.w("guard tick failed", e)
            }
            delay(TICK_MS)
        }
    }

    private fun tick() {
        if (!guard.locked || overlay.isShowing) return
        if (context.getSystemService(PowerManager::class.java)?.isInteractive != true) return
        if (!guard.isGuardEnabled()) return

        val usm = context.getSystemService(UsageStatsManager::class.java) ?: return
        val now = System.currentTimeMillis()
        val events = usm.queryEvents(now - LOOKBACK_MS, now) ?: return
        val event = UsageEvents.Event()
        var pkg: String? = null
        var cls: String? = null
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            @Suppress("DEPRECATION")
            if (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) {
                pkg = event.packageName
                cls = event.className
            }
        }
        if (pkg == null || cls == null || pkg == context.packageName) return

        if (pkg in Bypass.BYPASS_APPS) {
            VpnLog.i("guard: covered bypass app $pkg")
            overlay.showBypassApp()
            return
        }
        if (shouldBlock(pkg.lowercase(), cls.lowercase())) {
            VpnLog.i("guard: covered $cls")
            overlay.showBlock()
        }
    }

    private fun shouldBlock(pkg: String, cls: String): Boolean {
        val settings = pkg.contains("settings")

        // Deactivating the device admin is the step before uninstalling.
        if (cls.contains("deviceadminadd") && guard.isAdminActive()) return true

        // The guard's own switches: usage access and display-over-apps.
        if ((cls.contains("usageaccess") || cls.contains("overlaysettings") ||
                cls.contains("drawoverlay") || cls.contains("manageoverlay")) &&
            !guard.setupAllowed(Guard.SetupScreen.Guard)
        ) return true

        // The system VPN dialogs. "Manage" is the one with the Disconnect
        // button — never needed. "Confirm" is the consent prompt: our own (only
        // while re-enabling, which opens an allowance) or ANOTHER app's, which
        // would take the VPN slot and switch filtering off.
        if (pkg == "com.android.vpndialogs") {
            if (cls.contains("manage")) return true
            if (cls.contains("confirm") && !guard.setupAllowed(Guard.SetupScreen.VpnConsent)) return true
        }

        // Any VPN page in Settings (AOSP, Samsung, Xiaomi… all name it so):
        // disconnect, forget, or switch off Always-on all live there. Only the
        // Always-on setup step opens it, briefly.
        if (settings && cls.contains("vpn") && !guard.setupAllowed(Guard.SetupScreen.Vpn)) return true

        // A guest or second user on the phone runs without the app's tunnel.
        if (settings && (cls.contains("usersettings") || cls.contains("userdetails"))) return true

        return false
    }

    private object Bypass {
        /**
         * Apps whose whole purpose — or a built-in switch — routes browsing
         * around the phone's filtering: Tor, censorship circumventers, and
         * browsers with a built-in VPN or cloud rendering (Opera, Aloha, Puffin).
         * Blocking them at the DNS level is impossible because they don't ask
         * the phone's resolver, so the guard covers them instead.
         */
        val BYPASS_APPS = setOf(
            "org.torproject.torbrowser", "org.torproject.torbrowser_alpha",
            "org.torproject.android", "info.guardianproject.orfox",
            "com.psiphon3", "com.psiphon3.subscription",
            "org.getlantern.lantern",
            "com.opera.mini.native", "com.opera.mini.native.beta",
            "com.opera.browser", "com.opera.browser.beta", "com.opera.gx",
            "com.aloha.browser",
            "com.cloudmosa.puffin", "com.cloudmosa.puffinFree", "com.cloudmosa.puffinTV",
            "com.tenta.android",
        )
    }
}
