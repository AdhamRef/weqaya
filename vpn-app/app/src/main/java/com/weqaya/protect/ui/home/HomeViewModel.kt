package com.weqaya.protect.ui.home

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.vpn.OemPowerManager
import com.weqaya.protect.vpn.PrivateDnsDetector
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.WatchdogWorker
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class HomeUiState(
    val protection: ProtectionState = ProtectionState.Off,
    val account: Account? = null,
    val selected: Profile? = null,
    val dnsConflict: Boolean = false,
    val locked: Boolean = true,

    /* ── Strength checklist ── */
    val adminActive: Boolean = false,
    val guardEnabled: Boolean = false,
    val batteryUnrestricted: Boolean = true,
    /** The maker's name when its ROM has its own app-killer; null otherwise. */
    val vendorLabel: String? = null,
    val vendorDone: Boolean = false,
    val alwaysOn: Boolean = false,
    /** Private DNS points at this profile: protection outlives the app. */
    val nativeDns: Boolean = false,
    val dialog: HomeDialog? = null,
) {
    val hasProfile: Boolean get() = selected != null
    val isOn: Boolean get() = protection is ProtectionState.On
    val hasFailed: Boolean get() = protection is ProtectionState.Failed
}

enum class HomeDialog { Guard, AlwaysOn, Dns }

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val controller: ProtectionController,
    private val profileRepo: ProfileRepository,
    private val auth: AuthRepository,
    private val privateDns: PrivateDnsDetector,
    private val oem: OemPowerManager,
    private val store: WeqayaStore,
    val guard: Guard,
) : ViewModel() {

    private val local = MutableStateFlow(HomeUiState())

    val state: StateFlow<HomeUiState> = combine(
        controller.state,
        profileRepo.selectedProfile,
        auth.account,
        controller.alwaysOn,
        local,
    ) { protection, selected, account, alwaysOn, ui ->
        ui.copy(
            protection = protection,
            selected = selected,
            account = account,
            alwaysOn = alwaysOn == true || ui.alwaysOn,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState(),
    )

    init {
        refresh()
        viewModelScope.launch { store.locked.collect { v -> local.update { it.copy(locked = v) } } }
        viewModelScope.launch { store.vendorDone.collect { v -> local.update { it.copy(vendorDone = v) } } }
        // Before API 29 Always-on can't be read back, so a visit counts.
        viewModelScope.launch {
            store.alwaysOnDone.collect { v ->
                local.update { it.copy(alwaysOn = v && Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) }
            }
        }
    }

    /** Re-read everything the user may have changed in system settings. */
    fun onResume() = checkEnvironment()

    fun refresh() {
        checkEnvironment()
        viewModelScope.launch { profileRepo.refresh() }
    }

    private fun checkEnvironment() {
        viewModelScope.launch {
            val profile = profileRepo.selectedProfile.first()
            local.update {
                it.copy(
                    dnsConflict = profile != null && privateDns.conflictsWith(profile.dnsHostname),
                    nativeDns = profile != null && privateDns.alreadyProtectedBySystem(profile.dnsHostname),
                    adminActive = guard.isAdminActive(),
                    guardEnabled = guard.isGuardEnabled(),
                    batteryUnrestricted = oem.isIgnoringBatteryOptimizations(),
                    vendorLabel = oem.vendor.label.takeIf { _ -> oem.needsAutoStartHelp },
                )
            }
        }
    }

    /* ── Protection on / off ── */

    /** Call once VPN consent is in hand. */
    fun enableProtection(context: Context) {
        controller.start()
        WatchdogWorker.schedule(context)
    }

    /** Only possible once the commitment has been lifted. */
    fun disableProtection(context: Context) {
        if (state.value.locked) return
        controller.stop(userInitiated = true)
        WatchdogWorker.cancel(context)
    }

    fun relock() {
        viewModelScope.launch { guard.relock() }
    }

    /* ── Strength steps ── */

    fun openAdmin(activity: Context) {
        guard.allowSetupScreens()
        runCatching { activity.startActivity(guard.adminIntent()) }
    }

    fun openGuardSettings(activity: Context) {
        local.update { it.copy(dialog = null) }
        guard.allowSetupScreens()
        runCatching { activity.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
    }

    fun openAppInfo(activity: Context) {
        guard.allowSetupScreens()
        runCatching {
            activity.startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${activity.packageName}")),
            )
        }
    }

    fun requestBatteryExemption(activity: Context) {
        guard.allowSetupScreens()
        oem.requestIgnoreBatteryOptimizations(activity)
    }

    fun openVendorSettings(activity: Context) {
        guard.allowSetupScreens()
        oem.openAutoStartSettings(activity)
        viewModelScope.launch { store.setVendorDone() }
    }

    fun openAlwaysOn(activity: Context) {
        local.update { it.copy(dialog = null) }
        guard.allowSetupScreens()
        runCatching { activity.startActivity(Intent(Settings.ACTION_VPN_SETTINGS)) }
        viewModelScope.launch { store.setAlwaysOnDone() }
    }

    /** Copy the profile's name, then take the user to network settings. */
    fun openPrivateDns(activity: Context) {
        local.update { it.copy(dialog = null) }
        val host = state.value.selected?.dnsHostname ?: return
        runCatching {
            activity.getSystemService(ClipboardManager::class.java)
                ?.setPrimaryClip(ClipData.newPlainText("Weekaya", host))
        }
        guard.allowSetupScreens()
        runCatching { activity.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS)) }
    }

    fun showDialog(dialog: HomeDialog?) = local.update { it.copy(dialog = dialog) }
}
