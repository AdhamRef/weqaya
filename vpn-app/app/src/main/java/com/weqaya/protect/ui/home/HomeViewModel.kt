package com.weqaya.protect.ui.home

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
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
    /** Another VPN app is holding the slot, so protection can't start. */
    val otherVpn: Boolean = false,
    val locked: Boolean = true,

    /* ── Strength checklist ── */
    val adminActive: Boolean = false,
    val guardEnabled: Boolean = false,
    /** Where the guided guard setup stands: the next thing to do. */
    val guardStep: GuardStep = GuardStep.UsageAccess,
    /** Whether this phone needs the "restricted settings" detour at all. */
    val guardRestricted: Boolean = false,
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

enum class HomeDialog { Guard, Vendor, AlwaysOn, Dns }

/**
 * The guard's setup, in the only order that works on Android 13+ for an app
 * installed from a file:
 *
 *  1. [TrySwitch] — tap the usage-access switch once. It's greyed out, but the
 *     attempt is what makes Android offer the way to unlock it.
 *  2. [AllowRestricted] — App info → ⋮ → "Allow restricted settings".
 *  3. [UsageAccess] — now the switch works: turn it on.
 *  4. [Overlay] — "display over other apps".
 *
 * Phones without the restriction skip straight to 3. Once 3 and 4 are on, the
 * guard covers both pages, so they stay on — locked enabled, not disabled.
 */
enum class GuardStep { TrySwitch, AllowRestricted, UsageAccess, Overlay, Done }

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

    /** True while the user is out in Settings doing a guard step. */
    private var guardFlow = false

    /** Sticky for the session: once the detour was needed, keep showing it ticked. */
    private var guardRestrictedSeen = false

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
        viewModelScope.launch { controller.otherVpn.collect { v -> local.update { it.copy(otherVpn = v) } } }
        // Before API 29 Always-on can't be read back, so the user's word counts.
        viewModelScope.launch {
            store.alwaysOnDone.collect { v ->
                local.update { it.copy(alwaysOn = v && Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) }
            }
        }
    }

    /** Re-read everything the user may have changed in system settings. */
    fun onResume() = checkEnvironment(resumingGuard = guardFlow)

    fun refresh() {
        checkEnvironment()
        viewModelScope.launch { profileRepo.refresh() }
    }

    private fun checkEnvironment(resumingGuard: Boolean = false) {
        viewModelScope.launch {
            val profile = profileRepo.selectedProfile.first()
            val step = guardStep()
            if (step == GuardStep.TrySwitch || step == GuardStep.AllowRestricted) guardRestrictedSeen = true
            local.update {
                it.copy(
                    guardStep = step,
                    guardRestricted = guardRestrictedSeen,
                    dnsConflict = profile != null && privateDns.conflictsWith(profile.dnsHostname),
                    nativeDns = profile != null && privateDns.alreadyProtectedBySystem(profile.dnsHostname),
                    adminActive = guard.isAdminActive(),
                    guardEnabled = guard.isGuardEnabled(),
                    batteryUnrestricted = oem.isIgnoringBatteryOptimizations(),
                    vendorLabel = oem.vendor.label.takeIf { _ -> oem.needsAutoStartHelp },
                )
            }
            // Back from a guard step: show the next one straight away, so the
            // user is walked through without hunting for the button again.
            if (resumingGuard) {
                if (step == GuardStep.Done) {
                    guardFlow = false
                    local.update { it.copy(dialog = null) }
                } else {
                    local.update { it.copy(dialog = HomeDialog.Guard) }
                }
            }
        }
    }

    private fun guardStep(): GuardStep {
        val usage = guard.hasUsageAccess()
        val overlay = guard.canDrawOverlays()
        val blocked = guard.restrictedSettingsBlocked()
        val tried = guard.triedRestrictedSwitch
        return when {
            usage && overlay -> GuardStep.Done
            usage -> GuardStep.Overlay
            blocked == true && !tried -> GuardStep.TrySwitch
            blocked == true -> GuardStep.AllowRestricted
            // Can't read the restriction here: if a try didn't turn it on, the
            // switch was most likely greyed out.
            blocked == null && tried && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU ->
                GuardStep.AllowRestricted
            else -> GuardStep.UsageAccess
        }
    }

    /* ── Protection on / off ── */

    /** Call once VPN consent is in hand. */
    /** @return false when Android refused to start the service at all. */
    fun enableProtection(context: Context): Boolean {
        WatchdogWorker.schedule(context)
        return controller.start()
    }

    fun hasVpnConsent(): Boolean = controller.hasConsent()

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
        guard.allowSetupScreens(Guard.SetupScreen.Admin)
        runCatching { activity.startActivity(guard.adminIntent()) }
    }

    /** Do the guard step the user is on. */
    fun openGuardStep(activity: Context) {
        val intent = when (state.value.guardStep) {
            GuardStep.TrySwitch, GuardStep.UsageAccess -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) guard.triedRestrictedSwitch = true
                guard.usageAccessIntent()
            }
            GuardStep.AllowRestricted -> guard.appInfoIntent()
            GuardStep.Overlay -> guard.overlayIntent()
            GuardStep.Done -> return showDialog(null)
        }
        launchGuard(activity, intent)
    }

    /** "The switch works for me" — skip the detour and open usage access. */
    fun openUsageAccess(activity: Context) = launchGuard(activity, guard.usageAccessIntent())

    /** The way out of a greyed-out switch, offered from any step. */
    fun openAppInfo(activity: Context) = launchGuard(activity, guard.appInfoIntent())

    private fun launchGuard(activity: Context, intent: Intent) {
        local.update { it.copy(dialog = null) }
        guardFlow = true
        guard.allowSetupScreens(Guard.SetupScreen.Guard)
        runCatching { activity.startActivity(intent) }
            .onFailure { runCatching { activity.startActivity(guard.appInfoIntent()) } }
    }

    fun requestBatteryExemption(activity: Context) {
        oem.requestIgnoreBatteryOptimizations(activity)
    }

    fun openVendorSettings(activity: Context) {
        oem.openAutoStartSettings(activity)
    }

    /** No phone lets us read this setting back, so the user's word is what counts. */
    fun confirmVendor() {
        local.update { it.copy(dialog = null) }
        viewModelScope.launch { store.setVendorDone() }
    }

    fun openAlwaysOn(activity: Context) {
        if (alwaysOnReadable) local.update { it.copy(dialog = null) }
        guard.allowSetupScreens(Guard.SetupScreen.Vpn)
        runCatching { activity.startActivity(Intent(Settings.ACTION_VPN_SETTINGS)) }
    }

    fun confirmAlwaysOn() {
        local.update { it.copy(dialog = null) }
        viewModelScope.launch { store.setAlwaysOnDone() }
    }

    /** Before API 29 Always-on can't be read back, so we ask. */
    val alwaysOnReadable: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

    /** Copy the profile's name, then take the user to network settings. */
    fun openPrivateDns(activity: Context) {
        local.update { it.copy(dialog = null) }
        val host = state.value.selected?.dnsHostname ?: return
        runCatching {
            activity.getSystemService(ClipboardManager::class.java)
                ?.setPrimaryClip(ClipData.newPlainText("Weekaya", host))
        }
        runCatching { activity.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS)) }
    }

    fun showDialog(dialog: HomeDialog?) = local.update { it.copy(dialog = dialog) }
}
