package com.weqaya.protect.ui.login

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.R
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class LoginUiState(
    val phone: String = "",
    val password: String = "",
    val showPassword: Boolean = false,
    val loading: Boolean = false,
    /** String resource id, so the ViewModel holds no Context. */
    val errorRes: Int? = null,
    val signedIn: Boolean = false,
) {
    /**
     * Local sanity only — 8 digits is short enough to accept every country the
     * site supports. Real validation is the server's job; being stricter here
     * would just lock out a legitimate number we failed to anticipate.
     */
    val canSubmit: Boolean
        get() = !loading && phone.filter(Char::isDigit).length >= 8 && password.isNotEmpty()
}

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val auth: AuthRepository,
    private val profiles: ProfileRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(LoginUiState())
    val state: StateFlow<LoginUiState> = _state.asStateFlow()

    fun onPhoneChange(value: String) =
        // Strip as they type: users paste numbers with spaces, dashes and
        // brackets, and the server wants digits. Silently accepting all of it
        // beats an error message about formatting.
        _state.update { it.copy(phone = value.filter { c -> c.isDigit() || c == '+' }, errorRes = null) }

    fun onPasswordChange(value: String) = _state.update { it.copy(password = value, errorRes = null) }

    fun togglePasswordVisibility() = _state.update { it.copy(showPassword = !it.showPassword) }

    fun submit() {
        val current = _state.value
        if (!current.canSubmit) return

        _state.update { it.copy(loading = true, errorRes = null) }

        viewModelScope.launch {
            when (val result = auth.login(current.phone.trim(), current.password)) {
                is Outcome.Ok -> {
                    // Pull the profiles before leaving the screen so Home never
                    // opens empty — the first thing a new user must see is their
                    // profile, not a spinner or a "no profiles" empty state that
                    // looks like something went wrong.
                    profiles.refresh()
                    _state.update { it.copy(loading = false, signedIn = true) }
                }
                is Outcome.Failure -> _state.update {
                    it.copy(loading = false, errorRes = result.toMessageRes())
                }
            }
        }
    }
}

/** Map a failure to copy that tells the user what to do about it. */
private fun Outcome.Failure.toMessageRes(): Int = when (this) {
    is Outcome.Failure.Network -> R.string.login_error_network
    is Outcome.Failure.Server -> R.string.login_error_server
    // Auth can't reach here — AuthRepositoryImpl remaps a login 401 to an Api
    // failure precisely so it isn't mistaken for an expired session.
    is Outcome.Failure.Auth -> R.string.login_error_credentials
    is Outcome.Failure.Api -> when (code) {
        "invalid_credentials" -> R.string.login_error_credentials
        "too_many_attempts" -> R.string.login_error_throttled
        "unavailable" -> R.string.login_error_server
        else -> R.string.login_error_generic
    }
    is Outcome.Failure.Unknown -> R.string.login_error_generic
}
