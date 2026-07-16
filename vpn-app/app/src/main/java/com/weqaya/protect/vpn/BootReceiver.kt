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
            action != "android.intent.action.QUICKBOOT_POWERON"
        ) {
            return
        }

        // onReceive is on the main thread and must return in ~10s, after which
        // the process may be killed. goAsync() buys us the time to read DataStore.
        val pending = goAsync()
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
            try {
                val shouldBeOn = store.protectionSince.first() != null
                if (shouldBeOn && controller.hasConsent()) {
                    controller.start()
                }
                // Re-arm the watchdog: WorkManager's queue survives reboot, but
                // this costs nothing and covers the case where it didn't.
                WatchdogWorker.schedule(context)
            } finally {
                pending.finish()
            }
        }
    }
}
