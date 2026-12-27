package com.weqaya.protect.guard

import android.os.Build
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.vpn.OemPowerManager
import com.weqaya.protect.vpn.ProtectionController
import kotlinx.coroutines.flow.first
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The setup steps still open on this phone, by the ids the server knows
 * (lib/followup.ts). The rules match the home screen's list.
 */
@Singleton
class OpenSteps @Inject constructor(
    private val guard: Guard,
    private val controller: ProtectionController,
    private val oem: OemPowerManager,
    private val store: WeqayaStore,
) {
    /** @param nativeDns Private DNS does the work, so there is no tunnel to keep on. */
    suspend fun now(nativeDns: Boolean): List<String> = buildList {
        // Released: they may stop it, so nothing here is missing.
        if (!store.lockedNow()) return@buildList
        if (BuildConfig.HARD_LOCK) {
            if (!guard.isAdminActive()) add("admin")
            // It rides on our service, which can't run on a phone that refuses the VPN.
            if (!store.systemOnly.first() && !guard.isGuardEnabled() && guard.guardOffered()) add("guard")
        }
        val alwaysOn = controller.alwaysOn.value == true ||
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && store.alwaysOnDone.first()
        if (!nativeDns && !alwaysOn) add("alwaysOn")
        if (!oem.isIgnoringBatteryOptimizations()) add("battery")
    }
}
