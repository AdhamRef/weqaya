package com.weqaya.protect.ui.contact

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.R
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.ui.login.PhoneAnswer
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID
import javax.inject.Inject

/** As the server cuts it (lib/message-topics.ts). */
const val MAX_MESSAGE = 1000

data class ContactUiState(
    /** Null until the conversation has loaded once. */
    val messages: List<Message>? = null,
    val loadFailed: Boolean = false,
    val topic: MessageTopic? = null,
    val draft: String = "",
    val sending: Boolean = false,
    val errorRes: Int? = null,
    val phone: PhoneAnswer = PhoneAnswer(),
    /** Asked once per visit: whoever just told us isn't asked again with every line. */
    val phoneAsked: Boolean = false,
) {
    val canSend: Boolean get() = draft.isNotBlank() && !sending && messages != null && phone.ready
}

@HiltViewModel
class ContactViewModel @Inject constructor(saved: SavedStateHandle, private val repo: MessageRepository) : ViewModel() {

    private val _state = MutableStateFlow(ContactUiState(draft = saved.get<String>("draft").orEmpty()))
    val state: StateFlow<ContactUiState> = _state.asStateFlow()

    /** The id of the draft on its way: a retry must reuse it, an edit must not. */
    private var draftId: String? = null

    /** Raised by every send, so a refresh that started before it can't hide the new message. */
    private var sends = 0

    init {
        viewModelScope.launch { repo.phone.collect { p -> _state.update { it.copy(phone = it.phone.knowing(p)) } } }
    }

    suspend fun refresh() {
        val before = sends
        val result = repo.open()
        if (before != sends) return
        _state.update {
            if (result is Outcome.Ok) it.copy(messages = result.value, loadFailed = false)
            else it.copy(loadFailed = it.messages == null)
        }
    }

    fun retry() {
        _state.update { it.copy(loadFailed = false) }
        viewModelScope.launch { refresh() }
    }

    fun onTopic(topic: MessageTopic) = _state.update { it.copy(topic = topic) }

    fun onPhone(phone: PhoneAnswer) = _state.update { it.copy(phone = phone, errorRes = null) }

    fun onDraft(text: String) {
        draftId = null
        _state.update { it.copy(draft = text.take(MAX_MESSAGE), errorRes = null) }
    }

    fun send() {
        val s = _state.value
        if (!s.canSend) return
        val id = draftId ?: UUID.randomUUID().toString().also { draftId = it }
        sends++
        _state.update { it.copy(sending = true, errorRes = null) }
        viewModelScope.launch {
            val result = repo.send(id, s.topic, s.draft.trim(), s.phone.e164)
            sends++
            _state.update {
                if (result is Outcome.Ok) {
                    draftId = null
                    it.copy(messages = result.value, draft = "", topic = null, sending = false, phone = PhoneAnswer(s.phone.e164), phoneAsked = true)
                } else {
                    it.copy(sending = false, errorRes = (result as Outcome.Failure).toMessageRes())
                }
            }
        }
    }
}

private fun Outcome.Failure.toMessageRes(): Int = when {
    this is Outcome.Failure.Network -> R.string.login_error_network
    this is Outcome.Failure.Api && code == "rate_limited" -> R.string.contact_too_many
    else -> R.string.contact_failed
}
