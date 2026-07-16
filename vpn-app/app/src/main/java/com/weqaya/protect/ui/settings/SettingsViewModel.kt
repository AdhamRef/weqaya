package com.weqaya.protect.ui.settings

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.repository.AuthRepository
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
) {
    val isOn: Boolean get() = protection is ProtectionState.On
}

@HiltViewModel
class SettingsViewModel @Inject constructor(
    private val auth: AuthRepository,
    private val controller: ProtectionController,
) : ViewModel() {

    private val local = MutableStateFlow(SettingsUiState())

    val state: StateFlow<SettingsUiState> =
        combine(auth.account, controller.state, local) { account, protection, ui ->
            ui.copy(account = account, protection = protection)
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = SettingsUiState(),
        )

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

    fun askSignOut() = local.update { it.copy(showSignOutConfirm = true) }

    fun dismissSignOut() = local.update { it.copy(showSignOutConfirm = false) }

    /**
     * Sign out, taking protection down with it.
     *
     * Order matters: stop the tunnel *before* clearing the token, or the
     * service's parting "protection stopped" report has no credentials and the
     * dashboard is left showing a device that's still green.
     */
    fun signOut(context: Context) {
        viewModelScope.launch {
            controller.stop(userInitiated = true)
            WatchdogWorker.cancel(context)
            delay(400)
            auth.signOut()
            local.update { it.copy(showSignOutConfirm = false, signedOut = true) }
        }
    }
}
