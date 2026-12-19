package com.weqaya.protect.ui.settings

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountDeletion
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.R
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.vpn.CrashRecorder
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.WatchdogWorker
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class SettingsUiState(
    val account: Account? = null,
    val protection: ProtectionState = ProtectionState.Off,
    val showSignOutConfirm: Boolean = false,
    val signedOut: Boolean = false,
    /** Commitment lock engaged: sign-out (which would drop protection) is blocked. */
    val locked: Boolean = false,
    /**
     * Every protection the account holds. Almost always one — which is why the
     * switcher lives here and not on home, where a choice nobody has to make was
     * only ever in the way.
     */
    val profiles: List<Profile> = emptyList(),
    val selectedProfile: Profile? = null,
    val showProfilePicker: Boolean = false,
    /**
     * The stack trace from the last time the app died, if it ever did. Present
     * only on a phone that actually crashed, so it costs nothing on the ones that
     * work — and gives the ones that don't something to send us.
     */
    val lastCrash: String? = null,
    val showCrash: Boolean = false,
    /** When the user asked to stop (server time); null if they haven't. */
    val releaseRequestedAt: Long? = null,
    val stopDialog: StopDialog? = null,
    val stopBusy: Boolean = false,
    /** A short message after a stop attempt (string resource id). */
    val stopMessage: Int? = null,

    /* ── Account deletion (Google Play requirement) ── */
    val deletion: AccountDeletion? = null,
    val showDeleteConfirm: Boolean = false,
    val deleteBusy: Boolean = false,
    val deleteMessage: Int? = null,
) {
    /** Display only — the real check runs on the server's clock. */
    val releaseRemainingMs: Long?
        get() = releaseRequestedAt?.let { it + Guard.COOLDOWN_MS - System.currentTimeMillis() }

    val isOn: Boolean get() = protection is ProtectionState.On

    /** Switching is a way around the commitment, so it's hidden while locked. */
    val canSwitchProfile: Boolean get() = profiles.size > 1 && !locked
}

@HiltViewModel
class SettingsViewModel @Inject constructor(
    private val auth: AuthRepository,
    private val controller: ProtectionController,
    private val devices: DeviceRepository,
    private val profiles: ProfileRepository,
    private val crashRecorder: CrashRecorder,
    private val guard: Guard,
) : ViewModel() {

    private val local = MutableStateFlow(SettingsUiState(lastCrash = crashRecorder.lastCrash()))

    init {
        viewModelScope.launch {
            guard.releaseRequestedAt.collect { at -> local.update { it.copy(releaseRequestedAt = at) } }
        }
        loadDeletion()
    }

    /* ── Account deletion ── */

    private fun loadDeletion() {
        viewModelScope.launch {
            (auth.deletionStatus() as? Outcome.Ok)?.let { ok -> local.update { it.copy(deletion = ok.value) } }
        }
    }

    fun showDeleteConfirm(show: Boolean) = local.update { it.copy(showDeleteConfirm = show, deleteMessage = null) }

    fun requestDeletion() {
        viewModelScope.launch {
            local.update { it.copy(deleteBusy = true) }
            val result = auth.requestDeletion()
            local.update {
                it.copy(
                    deleteBusy = false,
                    showDeleteConfirm = false,
                    deletion = (result as? Outcome.Ok)?.value ?: it.deletion,
                    deleteMessage = if (result is Outcome.Ok) null else R.string.error_network,
                )
            }
        }
    }

    fun cancelDeletion() {
        viewModelScope.launch {
            local.update { it.copy(deleteBusy = true) }
            val result = auth.cancelDeletion()
            local.update {
                it.copy(
                    deleteBusy = false,
                    deletion = if (result is Outcome.Ok) null else it.deletion,
                    deleteMessage = if (result is Outcome.Ok) null else R.string.error_network,
                )
            }
        }
    }

    /* ── Stopping: request, wait, then stop ── */

    fun showStopDialog(dialog: StopDialog?) = local.update { it.copy(stopDialog = dialog, stopMessage = null) }

    fun requestStop() {
        viewModelScope.launch {
            local.update { it.copy(stopBusy = true) }
            val ok = guard.requestRelease()
            local.update {
                it.copy(
                    stopBusy = false,
                    stopDialog = null,
                    stopMessage = if (ok) null else R.string.stop_need_internet,
                )
            }
        }
    }

    fun cancelStop() {
        viewModelScope.launch { guard.cancelRelease() }
    }

    fun finishStop(context: Context) {
        viewModelScope.launch {
            local.update { it.copy(stopBusy = true) }
            val message = when (guard.finishRelease()) {
                Guard.ReleaseResult.Done -> {
                    controller.stop(userInitiated = true)
                    WatchdogWorker.cancel(context)
                    null
                }
                Guard.ReleaseResult.NoInternet -> R.string.stop_need_internet
                is Guard.ReleaseResult.TooEarly -> R.string.stop_too_early
                Guard.ReleaseResult.NotRequested -> null
            }
            local.update { it.copy(stopBusy = false, stopDialog = null, stopMessage = message) }
        }
    }

    val state: StateFlow<SettingsUiState> = combine(
        auth.account,
        controller.state,
        devices.locked,
        profiles.cachedProfiles,
        profiles.selectedProfile,
    ) { account, protection, locked, all, selected ->
        Snapshot(account, protection, locked, all, selected)
    }.combine(local) { data, ui ->
        ui.copy(
            account = data.account,
            protection = data.protection,
            locked = data.locked,
            profiles = data.profiles,
            selectedProfile = data.selected,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = SettingsUiState(),
    )

    private data class Snapshot(
        val account: Account?,
        val protection: ProtectionState,
        val locked: Boolean,
        val profiles: List<Profile>,
        val selected: Profile?,
    )

    fun showCrash(show: Boolean) = local.update { it.copy(showCrash = show) }

    /** Dismiss the report for good, once it's been sent or read. */
    fun clearCrash() {
        crashRecorder.clear()
        local.update { it.copy(lastCrash = null, showCrash = false) }
    }

    fun showProfilePicker(show: Boolean) = local.update { it.copy(showProfilePicker = show) }

    fun selectProfile(profile: Profile) {
        viewModelScope.launch {
            // Switching to protection that blocks less would be an easy way
            // around the commitment, so it's refused for its duration.
            if (state.value.locked) return@launch
            profiles.select(profile)
            local.update { it.copy(showProfilePicker = false) }
            // Switching while protected must rebuild the tunnel: the live
            // connection is bound to the old protection, so without this the user
            // would see the new name on screen while the old one still filtered.
            if (controller.state.value is ProtectionState.On) {
                controller.stop(userInitiated = true)
                delay(600)
                controller.start()
            }
        }
    }

    /**
     * Stop and start the tunnel.
     *
     * The one-tap fix for the app's most common complaint: protection that is
     * technically "on" but wedged after a network change (Wi-Fi → mobile data
     * with a dead DoT connection). Rather than explain that, we let them fix it.
     */
    fun reconnect() {
        viewModelScope.launch {
            controller.stop(userInitiated = true)
            // Let the service finish tearing the tunnel down. Starting into a
            // half-closed descriptor is how you get a tunnel that reports up and
            // resolves nothing.
            delay(600)
            controller.start()
        }
    }

    fun askSignOut() {
        // Signing out takes protection down with it, so while committed it's
        // simply not on offer — the UI hides it, and this refuses to open the
        // dialog even if something else calls in.
        if (state.value.locked) return
        local.update { it.copy(showSignOutConfirm = true) }
    }

    fun dismissSignOut() = local.update { it.copy(showSignOutConfirm = false) }

    /**
     * Sign out, taking protection down with it.
     *
     * Order matters: stop the tunnel *before* clearing the token, or the
     * service's parting "protection stopped" report has no credentials and the
     * dashboard is left showing a device that's still green.
     */
    fun signOut(context: Context) {
        if (state.value.locked) return
        viewModelScope.launch {
            controller.stop(userInitiated = true)
            WatchdogWorker.cancel(context)
            delay(400)
            auth.signOut()
            local.update { it.copy(showSignOutConfirm = false, signedOut = true) }
        }
    }
}

enum class StopDialog { Request, Finish }
