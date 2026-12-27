package com.weqaya.protect.ui.settings

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountEdit
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.R
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.ReviewDraft
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.ReviewStatus
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.guard.RequestCenter
import com.weqaya.protect.vpn.PrivateDnsDetector
import com.weqaya.protect.vpn.CrashRecorder
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.WatchdogWorker
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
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
    val locked: Boolean = true,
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
    val reviews: Reviews = Reviews(),
    /** Answers already read and put away. */
    val dismissed: Set<String> = emptySet(),
    /** Where we can reach them: what they last wrote to us, or their account's number. */
    val contactPhone: String? = null,
    /** The request being written, if any. */
    val asking: RequestType? = null,
    val requestBusy: Boolean = false,
    /** Why the last send or cancel failed (string resource id). */
    val requestError: Int? = null,
    /** Their own details are open for editing. */
    val editing: Boolean = false,
    val editBusy: Boolean = false,
    /** Why the last save failed (string resource id). */
    val editError: Int? = null,
    val edited: Boolean = false,
    /** The app can't be removed while this is on. */
    val adminActive: Boolean = false,
    /** Private DNS filters on its own, so stopping the app doesn't stop it. */
    val nativeDns: Boolean = false,
) {
    val stopRequest: ReviewRequest? get() = reviews.toShow(ReviewKind.Stop, dismissed, locked)
    val deleteRequest: ReviewRequest? get() = reviews.toShow(ReviewKind.Delete, dismissed, locked)
    val stopPending: Boolean get() = stopRequest?.status == ReviewStatus.Pending
    val deletePending: Boolean get() = deleteRequest?.status == ReviewStatus.Pending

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
    private val requests: RequestCenter,
    private val store: WeqayaStore,
    private val privateDns: PrivateDnsDetector,
) : ViewModel() {

    private val local = MutableStateFlow(SettingsUiState(lastCrash = crashRecorder.lastCrash()))

    init {
        viewModelScope.launch { requests.state.collect { v -> local.update { it.copy(reviews = v) } } }
        viewModelScope.launch { store.dismissedAnswers.collect { v -> local.update { it.copy(dismissed = v) } } }
        viewModelScope.launch { store.contactPhone.collect { v -> local.update { it.copy(contactPhone = v) } } }
    }

    fun onResume() {
        viewModelScope.launch {
            val profile = profiles.selectedProfile.first()
            local.update {
                it.copy(
                    adminActive = guard.isAdminActive(),
                    nativeDns = profile != null && privateDns.alreadyProtectedBySystem(profile.dnsHostname),
                )
            }
            requests.sync()
            local.update { it.copy(adminActive = guard.isAdminActive()) }
        }
    }

    /* ── Their own details ── */

    fun edit(open: Boolean) = local.update {
        // Closed mid-save, the answer would arrive with nowhere to show it.
        if (it.editBusy) it else it.copy(editing = open, editError = null, edited = it.edited && !open)
    }

    fun saveAccount(edit: AccountEdit) {
        if (local.value.editBusy) return
        local.update { it.copy(editBusy = true, editError = null) }
        viewModelScope.launch {
            val error = (auth.update(edit) as? Outcome.Failure)?.toEditError()
            local.update { it.copy(editBusy = false, editError = error, editing = error != null, edited = error == null) }
        }
    }

    /* ── Asking to stop, or to delete the account ── */

    fun ask(type: RequestType?) = local.update { it.copy(asking = type, requestError = null) }

    fun send(draft: ReviewDraft) = request { requests.send(draft) }

    fun cancelRequest(kind: ReviewKind) = request { requests.cancel(kind) }

    private fun request(call: suspend () -> Outcome<Reviews>) {
        if (local.value.requestBusy) return
        viewModelScope.launch {
            local.update { it.copy(requestBusy = true, requestError = null) }
            val error = when (call()) {
                is Outcome.Ok -> null
                Outcome.Failure.Network -> R.string.error_network
                Outcome.Failure.Auth -> R.string.session_expired
                else -> R.string.request_failed
            }
            local.update { it.copy(requestBusy = false, requestError = error, asking = it.asking.takeIf { error != null }) }
        }
    }

    fun dismiss(request: ReviewRequest) {
        viewModelScope.launch { request.answerKey?.let { store.dismissAnswer(it) } }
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
                controller.reconnect()
            }
        }
    }

    /**
     * Rebuild the tunnel.
     *
     * The one-tap fix for the app's most common complaint: protection that is
     * technically "on" but wedged after a network change (Wi-Fi → mobile data
     * with a dead DoT connection). Rather than explain that, we let them fix it.
     */
    fun reconnect() {
        controller.reconnect()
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

private fun Outcome.Failure.toEditError(): Int = when (this) {
    Outcome.Failure.Network -> R.string.error_network
    Outcome.Failure.Auth -> R.string.session_expired
    Outcome.Failure.Server -> R.string.login_error_server
    is Outcome.Failure.Api -> when (code) {
        "wrong_password" -> R.string.account_wrong_password
        "phone_taken" -> R.string.account_phone_taken
        "invalid_phone" -> R.string.register_error_invalid_phone
        "weak_password" -> R.string.register_error_weak_password
        "too_many_attempts" -> R.string.login_error_throttled
        else -> R.string.account_failed
    }
    Outcome.Failure.Unknown -> R.string.account_failed
}
