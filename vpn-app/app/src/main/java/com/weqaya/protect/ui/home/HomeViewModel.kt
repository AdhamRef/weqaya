package com.weqaya.protect.ui.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.ProfileRepository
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

/**
 * What the phone's own Private DNS setting is doing to us.
 *
 * Surfaced in the UI because in [PrivateDnsDetector.Mode.Strict] the platform
 * overrides our resolver and DNS breaks device-wide — a failure the user would
 * otherwise experience as "وقاية broke my internet", with no way to connect the
 * two.
 */
sealed interface DnsConflict {
    data object None : DnsConflict

    /** Private DNS points somewhere else; it wins and we're bypassed. */
    data class Conflicting(val hostname: String) : DnsConflict

    /** Private DNS already points at this profile — protection is on natively. */
    data object AlreadyProtected : DnsConflict
}

data class HomeUiState(
    val protection: ProtectionState = ProtectionState.Off,
    val account: Account? = null,
    val profiles: List<Profile> = emptyList(),
    val selected: Profile? = null,
    val lastSyncAt: Long? = null,
    val dnsConflict: DnsConflict = DnsConflict.None,
    val batteryUnrestricted: Boolean = true,
    val showProfilePicker: Boolean = false,
) {
    val hasProfile: Boolean get() = selected != null
    val isOn: Boolean get() = protection is ProtectionState.On
}

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val controller: ProtectionController,
    private val profileRepo: ProfileRepository,
    private val deviceRepo: DeviceRepository,
    private val auth: AuthRepository,
    private val privateDns: PrivateDnsDetector,
) : ViewModel() {

    private val local = MutableStateFlow(HomeUiState())

    val state: StateFlow<HomeUiState> = combine(
        controller.state,
        profileRepo.cachedProfiles,
        profileRepo.selectedProfile,
        auth.account,
        deviceRepo.lastSyncAt,
    ) { protection, profiles, selected, account, lastSync ->
        Quint(protection, profiles, selected, account, lastSync)
    }.combine(local) { data, ui ->
        ui.copy(
            protection = data.protection,
            profiles = data.profiles,
            selected = data.selected,
            account = data.account,
            lastSyncAt = data.lastSync,
        )
    }.stateIn(
        scope = viewModelScope,
        // Keep collecting for 5s past the last subscriber so a rotation or a
        // trip to Settings doesn't tear down and re-run the whole chain.
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState(),
    )

    private data class Quint(
        val protection: ProtectionState,
        val profiles: List<Profile>,
        val selected: Profile?,
        val account: Account?,
        val lastSync: Long?,
    )

    init {
        refresh()
    }

    /**
     * Re-read the things that can change while we're backgrounded.
     *
     * Called on every resume, not just at start: the user may have flipped
     * Private DNS or the battery exemption in system settings and come straight
     * back, and a stale warning is worse than none.
     */
    fun onResume() {
        checkEnvironment()
    }

    private fun checkEnvironment() {
        viewModelScope.launch {
            val profile = profileRepo.selectedProfile.first()
            val conflict = when {
                profile == null -> DnsConflict.None
                privateDns.alreadyProtectedBySystem(profile.dnsHostname) -> DnsConflict.AlreadyProtected
                privateDns.conflictsWith(profile.dnsHostname) ->
                    DnsConflict.Conflicting(privateDns.strictHostname().orEmpty())
                else -> DnsConflict.None
            }
            local.update {
                it.copy(
                    dnsConflict = conflict,
                    batteryUnrestricted = deviceRepo.isBatteryOptimizationDisabled(),
                )
            }
        }
    }

    fun refresh() {
        checkEnvironment()
        viewModelScope.launch { profileRepo.refresh() }
    }

    /**
     * Called once consent is in hand — [ProtectionController.start] would fail
     * without it, so the UI must run the system dialog first.
     */
    fun enableProtection(context: android.content.Context) {
        controller.start()
        // Arm the watchdog alongside the tunnel, not at app start: there's
        // nothing to watch until the user has actually asked for protection.
        WatchdogWorker.schedule(context)
    }

    fun disableProtection(context: android.content.Context) {
        controller.stop(userInitiated = true)
        // Stop the watchdog too, or it would dutifully turn protection back on
        // within 15 minutes and the user would think the app ignored them.
        WatchdogWorker.cancel(context)
    }

    fun showProfilePicker(show: Boolean) = local.update { it.copy(showProfilePicker = show) }

    fun selectProfile(profile: Profile) {
        viewModelScope.launch {
            profileRepo.select(profile)
            local.update { it.copy(showProfilePicker = false) }
            // Switching profiles while protected must rebuild the tunnel: the
            // DoT hostname is baked into the live connection, so without this the
            // user would see the new profile named on screen while the old one
            // was still doing the filtering.
            if (controller.state.value is ProtectionState.On) {
                controller.stop(userInitiated = true)
                controller.start()
            }
        }
    }
}
