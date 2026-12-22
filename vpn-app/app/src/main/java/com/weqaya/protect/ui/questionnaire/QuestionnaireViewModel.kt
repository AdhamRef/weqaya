package com.weqaya.protect.ui.questionnaire

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.R
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.QuestionnaireResult
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.ui.login.Country
import com.weqaya.protect.ui.login.DEFAULT_COUNTRY
import com.weqaya.protect.ui.login.digitsOnly
import com.weqaya.protect.ui.login.toE164
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/**
 * One step of the flow. The list is built from the answers so far — exactly like
 * the website's `phases` memo — so a step only appears when it has something to
 * ask.
 */
enum class Phase { AUDIENCE, BLOCK, APPS, BENEFICIARIES, SIGNUP }

data class QuestionnaireUiState(
    val step: Int = 0,
    val audience: String? = null,
    val block: Set<String> = emptySet(),
    // Which apps to block, plus two simple protections.
    val apps: Set<String> = emptySet(),
    val safeSearch: Boolean = true,
    val blockBypass: Boolean = true,
    val denylist: List<String> = emptyList(),
    val showAllApps: Boolean = false,
    // How many people this protection will benefit (impact/usage analytics).
    // null = "use the derived default"; a number = the user's explicit choice.
    val beneficiaryCountRaw: Int? = null,
    // Sign-up fields (last step).
    val name: String = "",
    val country: Country = DEFAULT_COUNTRY,
    val national: String = "",
    val password: String = "",
    val showPassword: Boolean = false,
    val loading: Boolean = false,
    val errorRes: Int? = null,
    val signedIn: Boolean = false,
) {
    val e164: String get() = toE164(country.dial, national)

    /** Protecting one phone benefits one person unless they say otherwise. */
    val beneficiaryCount: Int get() = beneficiaryCountRaw ?: 1

    /** Whether the block choices call for a personal profile of their own. */
    private val showApps: Boolean get() = block.isNotEmpty()

    /** Only a family has a number worth asking for; one person is always one. */
    private val showBeneficiaries: Boolean get() = audience == "family" || audience == "another_family"

    /** Set up for someone who may well be holding a different phone. */
    val forSomeoneElse: Boolean get() = audience != null && audience != "self" && audience != "family"

    /** The ordered flow, rebuilt from the answers on every state change. */
    val phases: List<Phase>
        get() = buildList {
            add(Phase.AUDIENCE)
            add(Phase.BLOCK)
            if (showApps) add(Phase.APPS)
            if (showBeneficiaries) add(Phase.BENEFICIARIES)
            add(Phase.SIGNUP)
        }

    val totalSteps: Int get() = phases.size

    val phase: Phase get() = phases[step.coerceIn(0, totalSteps - 1)]

    /** Whether the current step is complete enough to advance / submit. */
    val canProceed: Boolean
        get() = when (phase) {
            Phase.AUDIENCE -> audience != null
            Phase.BLOCK -> block.isNotEmpty()
            // Apps and beneficiaries are answered by their defaults.
            Phase.APPS, Phase.BENEFICIARIES -> true
            Phase.SIGNUP -> !loading &&
                name.trim().length >= 2 &&
                digitsOnly(national).length >= 6 &&
                password.length >= 8
        }

    val isLastStep: Boolean get() = step == totalSteps - 1
}

/**
 * Drives the native new-user journey: the website's full assessment, then
 * sign-up — ending in a created account whose NextDNS profile is already
 * provisioned server-side from these exact answers.
 */
@HiltViewModel
class QuestionnaireViewModel @Inject constructor(
    private val auth: AuthRepository,
    private val profiles: ProfileRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(QuestionnaireUiState())
    val state: StateFlow<QuestionnaireUiState> = _state.asStateFlow()

    /**
     * Choosing who to protect also applies that audience's protection preset —
     * the recommendation. A non-technical parent never faces the category step
     * blank; they just adjust what we picked. Re-applied if they change their
     * mind about the audience.
     */
    fun selectAudience(value: String) = _state.update {
        val preset = presetForAudience(value)
        it.copy(
            audience = value,
            block = preset.block.toSet(),
            apps = preset.apps.toSet(),
            safeSearch = preset.safeSearch,
            blockBypass = preset.blockBypass,
            errorRes = null,
        )
    }

    fun toggleBlock(value: String) = _state.update {
        // Pornography is mandatory — it can never be turned off.
        if (value == LOCKED_BLOCK) it
        else it.copy(block = it.block.toggle(value), errorRes = null)
    }

    fun toggleApp(id: String) = _state.update { it.copy(apps = it.apps.toggle(id)) }

    fun toggleAllApps() = _state.update { it.copy(showAllApps = !it.showAllApps) }

    fun setSafeSearch(value: Boolean) = _state.update { it.copy(safeSearch = value) }

    fun setBlockBypass(value: Boolean) = _state.update { it.copy(blockBypass = value) }

    /** Add a site to the custom denylist. Silently ignores anything unparseable. */
    fun addDomain(raw: String) {
        val domain = normalizeDomain(raw) ?: return
        _state.update {
            if (domain in it.denylist) it else it.copy(denylist = it.denylist + domain)
        }
    }

    fun removeDomain(domain: String) = _state.update {
        it.copy(denylist = it.denylist - domain)
    }

    fun setBeneficiaryCount(count: Int) = _state.update {
        it.copy(beneficiaryCountRaw = count.coerceIn(1, 999))
    }

    fun onName(value: String) = _state.update { it.copy(name = value, errorRes = null) }
    fun onCountry(country: Country) = _state.update { it.copy(country = country, errorRes = null) }
    fun onNational(value: String) = _state.update {
        it.copy(national = digitsOnly(value).trimStart('0'), errorRes = null)
    }
    fun onPassword(value: String) = _state.update { it.copy(password = value, errorRes = null) }
    fun togglePasswordVisibility() = _state.update { it.copy(showPassword = !it.showPassword) }

    /** True when [back] should leave the questionnaire entirely (step 0). */
    fun back(): Boolean {
        val s = _state.value
        if (s.loading) return false
        if (s.step == 0) return true
        _state.update { it.copy(step = it.step - 1, errorRes = null) }
        return false
    }

    fun next() {
        val s = _state.value
        if (!s.canProceed) return
        if (s.isLastStep) submit() else _state.update { it.copy(step = it.step + 1) }
    }

    /**
     * Gentle auto-advance after a single-select answer — the website's 260ms
     * pause, which makes the flow feel effortless rather than abrupt. Guarded on
     * the step still being the one that was answered, so a fast tap on "back"
     * can't be undone by a stale advance.
     */
    fun advanceFrom(step: Int) = _state.update {
        if (it.step == step && it.step < it.totalSteps - 1) it.copy(step = it.step + 1) else it
    }

    private fun submit() {
        val s = _state.value
        _state.update { it.copy(loading = true, errorRes = null) }
        viewModelScope.launch {
            val result = auth.register(
                name = s.name.trim(),
                phone = s.e164,
                password = s.password,
                answers = QuestionnaireResult(
                    audience = s.audience.orEmpty(),
                    block = s.block.toList(),
                    devices = THIS_DEVICE,
                    apps = s.apps.toList(),
                    safeSearch = s.safeSearch,
                    blockBypass = s.blockBypass,
                    denylist = s.denylist,
                    beneficiaryCount = if (s.audience != "self") s.beneficiaryCount else null,
                ),
            )
            when (result) {
                is Outcome.Ok -> {
                    // Pull the freshly-provisioned profile before leaving, so Home
                    // opens on the shield, not an empty state.
                    profiles.refresh()
                    _state.update { it.copy(loading = false, signedIn = true) }
                }
                is Outcome.Failure -> _state.update {
                    it.copy(loading = false, errorRes = result.toMessageRes())
                }
            }
        }
    }

    private fun Set<String>.toggle(v: String): Set<String> =
        if (contains(v)) this - v else this + v
}

private fun Outcome.Failure.toMessageRes(): Int = when (this) {
    is Outcome.Failure.Network -> R.string.login_error_network
    is Outcome.Failure.Server -> R.string.login_error_server
    is Outcome.Failure.Api -> when (code) {
        "invalid_phone" -> R.string.register_error_invalid_phone
        "phone_taken" -> R.string.register_error_phone_taken
        "too_many_attempts" -> R.string.login_error_throttled
        "provision_failed" -> R.string.register_error_provision
        "weak_password" -> R.string.register_error_weak_password
        else -> R.string.register_error_generic
    }
    else -> R.string.register_error_generic
}
