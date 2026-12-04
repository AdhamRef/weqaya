package com.weqaya.protect.vpn

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.weqaya.protect.data.local.WeqayaStore
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Restores protection after a reboot.
 *
 * This matters more than it looks. Protection that quietly doesn't come back
 * after a restart is the worst failure this app has: the shield is off, nobody
 * is told, and the person who set it up believes they're covered. A phone
 * reboots for updates, for battery, by accident — it can't be a moment of
 * exposure.
 *
 * VPN consent survives reboots, so this needs no user interaction; that's what
 * makes an automatic restore possible at all.
 */
@AndroidEntryPoint
class BootReceiver : BroadcastReceiver() {

    @Inject lateinit var controller: ProtectionController
    @Inject lateinit var store: WeqayaStore

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        if (action != Intent.ACTION_BOOT_COMPLETED &&
            // HTC/Xiaomi and others ship this instead of the standard action on
            // some builds. Harmless to accept both; missing it means no restore
            // at all on those phones.
            action != "android.intent.action.QUICKBOOT_POWERON" &&
            // An update replaces the process; protection must survive it.
            action != Intent.ACTION_MY_PACKAGE_REPLACED
        ) {
            return
        }

        // onReceive is on the main thread and must return in ~10s, after which
        // the process may be killed. goAsync() buys us the time to read DataStore.
        val pending = goAsync()
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
            try {
                // A locked device must be restored on boot regardless of whether
                // a start time survived — the commitment outranks the heuristic.
                val shouldBeOn = store.lockedNow() || store.protectionSince.first() != null
                if (shouldBeOn && controller.hasConsent()) {
                    // BOOT_COMPLETED puts us on the platform's temporary
                    // allowlist, which is what lets a background foreground-service
                    // start succeed here at all. The window is short and closes
                    // whether or not goAsync() is still holding, so a failure is
                    // expected on slow phones — the watchdog is the second line.
                    if (!controller.start()) {
                        VpnLog.w("boot restore could not start the service; watchdog will retry")
                    }
                }
                // Re-arm the watchdog: WorkManager's queue survives reboot, but
                // this costs nothing and covers the case where it didn't.
                WatchdogWorker.schedule(context)
            } catch (e: Exception) {
                // A throw here would be an uncaught exception on a background
                // thread during boot: the process dies, protection never comes
                // back, and nothing is logged. Never worth it.
                VpnLog.e("boot restore failed", e)
            } finally {
                pending.finish()
            }
        }
    }
}
