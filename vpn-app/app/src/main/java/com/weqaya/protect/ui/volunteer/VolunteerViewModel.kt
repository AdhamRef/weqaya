package com.weqaya.protect.ui.volunteer

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.R
import com.weqaya.protect.domain.Outcome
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

data class VolunteerUiState(
    val ways: Set<String> = emptySet(),
    val note: String = "",
    val sending: Boolean = false,
    val sent: Boolean = false,
    val errorRes: Int? = null,
    val phone: PhoneAnswer = PhoneAnswer(),
) {
    val canSend: Boolean get() = !sending && !sent && phone.ready && (ways.isNotEmpty() || note.isNotBlank())
}

@HiltViewModel
class VolunteerViewModel @Inject constructor(
    saved: SavedStateHandle,
    private val repo: MessageRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(VolunteerUiState(ways = setOfNotNull(saved.get<String>("way"))))
    val state: StateFlow<VolunteerUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { repo.phone.collect { p -> _state.update { it.copy(phone = it.phone.knowing(p)) } } }
    }

    fun onPhone(phone: PhoneAnswer) = _state.update { it.copy(phone = phone, errorRes = null) }

    fun onWay(way: String) = _state.update {
        it.copy(ways = if (way in it.ways) it.ways - way else it.ways + way, errorRes = null)
    }

    fun onNote(text: String) = _state.update { it.copy(note = text.take(MAX_MESSAGE), errorRes = null) }

    fun send() {
        val s = _state.value
        if (!s.canSend) return
        _state.update { it.copy(sending = true, errorRes = null) }
        viewModelScope.launch {
            val result = repo.volunteer(s.ways.toList(), s.note.trim(), s.phone.e164)
            _state.update {
                if (result is Outcome.Failure) it.copy(sending = false, errorRes = result.toMessageRes())
                else it.copy(sending = false, sent = true)
            }
        }
    }
}

private fun Outcome.Failure.toMessageRes(): Int = when {
    this is Outcome.Failure.Network -> R.string.login_error_network
    this is Outcome.Failure.Api && code == "rate_limited" -> R.string.volunteer_too_many
    else -> R.string.volunteer_failed
}
