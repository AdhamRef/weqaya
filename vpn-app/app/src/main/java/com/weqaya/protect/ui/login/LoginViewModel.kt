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
    /** Chosen dialling country — Egypt by default, since the audience is Egypt-first. */
    val country: Country = DEFAULT_COUNTRY,
    /** The national part only (no country code). Composed with [country] on submit. */
    val national: String = "",
    val password: String = "",
    val showPassword: Boolean = false,
    val loading: Boolean = false,
    /** String resource id, so the ViewModel holds no Context. */
    val errorRes: Int? = null,
    val signedIn: Boolean = false,
) {
    /** The full number the server sees, e.g. "+201012345678" (or "" if empty). */
    val e164: String get() = toE164(country.dial, national)

    /**
     * Local sanity only — 6 national digits is short enough to accept every
     * country the site supports. Real validation is the server's job; being
     * stricter here would just lock out a legitimate number we failed to
     * anticipate.
     */
    val canSubmit: Boolean
        get() = !loading && national.filter(Char::isDigit).length >= 6 && password.isNotEmpty()
}


@HiltViewModel
class LoginViewModel @Inject constructor(
    private val auth: AuthRepository,
    private val profiles: ProfileRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(LoginUiState())
    val state: StateFlow<LoginUiState> = _state.asStateFlow()

    fun onNationalChange(value: String) =
        // Keep only digits and drop leading zeros as they type: many people enter
        // the Egyptian "01…" form, but the national part should start at "1…" so
        // it composes to a correct "+20…". Matches the website's phone input.
        _state.update {
            it.copy(national = value.filter(Char::isDigit).trimStart('0'), errorRes = null)
        }

    fun onCountryChange(country: Country) = _state.update { it.copy(country = country, errorRes = null) }

    fun onPasswordChange(value: String) = _state.update { it.copy(password = value, errorRes = null) }

    fun togglePasswordVisibility() = _state.update { it.copy(showPassword = !it.showPassword) }

    fun submit() {
        val current = _state.value
        if (!current.canSubmit) return

        _state.update { it.copy(loading = true, errorRes = null) }

        viewModelScope.launch {
            when (val result = auth.login(current.e164, current.password)) {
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
