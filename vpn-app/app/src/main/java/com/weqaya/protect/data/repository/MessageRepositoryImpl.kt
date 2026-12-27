package com.weqaya.protect.data.repository

import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.MessagesResponse
import com.weqaya.protect.data.remote.SendMessageRequest
import com.weqaya.protect.data.remote.VolunteerRequest
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.remote.apiCall
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.map
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.model.VolunteerOffer
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.vpn.Notifications
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class MessageRepositoryImpl @Inject constructor(
    private val api: WeqayaApi,
    private val store: WeqayaStore,
    private val json: Json,
    private val notifications: Notifications,
) : MessageRepository {

    override val unread: Flow<Boolean> = store.replyUnread

    override val phone: Flow<String?> = store.contactPhone

    override suspend fun open(): Outcome<List<Message>> = read(apiCall(json) { api.messages() })

    override suspend fun send(id: String, topic: MessageTopic?, text: String, phone: String): Outcome<List<Message>> =
        read(apiCall(json) { api.sendMessage(SendMessageRequest(id, topic?.wire.orEmpty(), text, store.deviceId(), phone)) })
            .also { if (it is Outcome.Ok) store.setContactPhone(phone) }

    override suspend fun volunteer(offer: VolunteerOffer, phone: String): Outcome<Unit> =
        apiCall(json) {
            with(offer) { api.volunteer(VolunteerRequest(ways, note, phone, age, occupation, job, gender, city, hours, skills, skillsNote)) }
        }
            .also { if (it is Outcome.Ok) store.setContactPhone(phone) }

    override suspend fun check() {
        val result = apiCall(json) { api.peekReply() }
        if (result is Outcome.Ok) heard(result.value.replyAtMs)
    }

    override suspend fun heard(replyAt: Long?) {
        if (replyAt == null) store.setReplyRead() else if (store.hearReply(replyAt)) notifications.replied()
    }

    private suspend fun read(result: Outcome<MessagesResponse>): Outcome<List<Message>> {
        if (result is Outcome.Ok) {
            store.setReplyRead()
            notifications.clearReplied()
        }
        return result.map { r ->
            r.messages.map { m ->
                Message(m.id, m.fromTeam, m.text, MessageTopic.entries.firstOrNull { it.wire == m.topic }, m.atMs)
            }
        }
    }
}
