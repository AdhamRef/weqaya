package com.weqaya.protect.ui.volunteer

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.R
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.VolunteerOffer
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.ui.contact.MAX_MESSAGE
import com.weqaya.protect.ui.login.PhoneAnswer
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Three short pages: how they'd help, who they are, and their time and skills. */
enum class VolunteerStep { Ways, About, Skills }

data class VolunteerUiState(
    val step: VolunteerStep = VolunteerStep.Ways,
    val offer: VolunteerOffer = VolunteerOffer(),
    val sending: Boolean = false,
    val sent: Boolean = false,
    val errorRes: Int? = null,
    val phone: PhoneAnswer = PhoneAnswer(),
) {
    /** What this page needs. Everything else on it is optional. */
    val canProceed: Boolean
        get() = !sending && !sent && when (step) {
            VolunteerStep.Ways -> offer.ways.isNotEmpty()
            VolunteerStep.About ->
                offer.age.isNotEmpty() && offer.occupation.isNotEmpty() && (offer.occupation !in WORKING || offer.job.isNotBlank())
            VolunteerStep.Skills -> offer.hours.isNotEmpty() && phone.ready
        }
}

@HiltViewModel
class VolunteerViewModel @Inject constructor(
    saved: SavedStateHandle,
    private val repo: MessageRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(
        VolunteerUiState(offer = VolunteerOffer(ways = listOfNotNull(saved.get<String>("way")))),
    )
    val state: StateFlow<VolunteerUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { repo.phone.collect { p -> _state.update { it.copy(phone = it.phone.knowing(p)) } } }
    }

    fun onPhone(phone: PhoneAnswer) = _state.update { it.copy(phone = phone, errorRes = null) }

    fun onOffer(offer: VolunteerOffer) = _state.update {
        it.copy(offer = offer.copy(note = offer.note.take(MAX_MESSAGE), job = offer.job.take(80), city = offer.city.take(60), skillsNote = offer.skillsNote.take(300)), errorRes = null)
    }

    /** False when there is no page before this one. */
    fun back(): Boolean {
        val s = _state.value
        // Leaving mid-send would hide whether it arrived.
        if (s.sending) return true
        if (s.sent || s.step == VolunteerStep.Ways) return false
        _state.update { it.copy(step = VolunteerStep.entries[it.step.ordinal - 1], errorRes = null) }
        return true
    }

    fun next() {
        val s = _state.value
        if (!s.canProceed) return
        if (s.step != VolunteerStep.Skills) {
            _state.update { it.copy(step = VolunteerStep.entries[it.step.ordinal + 1], errorRes = null) }
            return
        }
        _state.update { it.copy(sending = true, errorRes = null) }
        viewModelScope.launch {
            val result = repo.volunteer(s.offer.asked(), s.phone.e164)
            _state.update {
                if (result is Outcome.Failure) it.copy(sending = false, errorRes = result.toMessageRes())
                else it.copy(sending = false, sent = true)
            }
        }
    }
}

/** Trimmed, and without words typed for an answer they then changed. */
private fun VolunteerOffer.asked() = copy(
    note = if ("other" in ways) note.trim() else "",
    job = if (occupation == "student" || occupation in WORKING) job.trim() else "",
    city = city.trim(),
    skillsNote = skillsNote.trim(),
)

private fun Outcome.Failure.toMessageRes(): Int = when {
    this is Outcome.Failure.Network -> R.string.login_error_network
    this is Outcome.Failure.Api && code == "rate_limited" -> R.string.volunteer_too_many
    else -> R.string.volunteer_failed
}
