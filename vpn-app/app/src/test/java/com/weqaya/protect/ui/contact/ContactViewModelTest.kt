package com.weqaya.protect.ui.contact

import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.model.VolunteerOffer
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.ui.login.COUNTRIES
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import androidx.lifecycle.SavedStateHandle
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test

@OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
class ContactViewModelTest {
    private class Fake : MessageRepository {
        val ids = mutableListOf<String>()
        val phones = mutableListOf<String>()
        override val phone = MutableStateFlow<String?>("+201001234567")
        val stored = mutableListOf<Message>()
        var online = true
        override val unread = flowOf(false)
        override suspend fun open(): Outcome<List<Message>> = if (online) Outcome.Ok(stored.toList()) else Outcome.Failure.Network
        override suspend fun send(id: String, topic: MessageTopic?, text: String, phone: String): Outcome<List<Message>> {
            ids += id
            phones += phone
            if (!online) return Outcome.Failure.Network
            stored += Message(id, false, text, topic, 1L)
            return Outcome.Ok(stored.toList())
        }
        override suspend fun volunteer(offer: VolunteerOffer, phone: String): Outcome<Unit> = Outcome.Ok(Unit)
        override suspend fun check() = Unit
        override suspend fun heard(replyAt: Long?) = Unit
    }

    private val repo = Fake()

    @Before fun setUp() = Dispatchers.setMain(Dispatchers.Unconfined)
    @After fun tearDown() = Dispatchers.resetMain()

    @Test fun `a failed send keeps the text and retries under the same id`() = runBlocking {
        val vm = ContactViewModel(SavedStateHandle(), repo).apply { refresh() }
        vm.onTopic(MessageTopic.Idea)
        vm.onDraft("أريد أن أساعد")
        repo.online = false
        vm.send()
        assertEquals("أريد أن أساعد", vm.state.value.draft)
        assertNotNull(vm.state.value.errorRes)
        repo.online = true
        vm.send()
        assertEquals(repo.ids[0], repo.ids[1])
        assertEquals("", vm.state.value.draft)
        assertEquals(MessageTopic.Idea, vm.state.value.messages!!.single().topic)
    }

    @Test fun `an edited message is a new one`() = runBlocking {
        val vm = ContactViewModel(SavedStateHandle(), repo).apply { refresh() }
        repo.online = false
        vm.onDraft("أ")
        vm.send()
        vm.onDraft("ب")
        vm.send()
        assertNotEquals(repo.ids[0], repo.ids[1])
    }

    @Test fun `nothing to send, or not loaded yet, sends nothing`() = runBlocking {
        val vm = ContactViewModel(SavedStateHandle(), repo)
        vm.onDraft("سؤال")
        vm.send()
        assertNull(vm.state.value.messages)
        vm.refresh()
        vm.onDraft("   ")
        vm.send()
        assertEquals(0, repo.ids.size)
    }

    @Test fun `their number is ticked already, and goes with the message`() = runBlocking {
        val vm = ContactViewModel(SavedStateHandle(), repo).apply { refresh() }
        assertEquals(true, vm.state.value.phone.same)
        vm.onDraft("سؤال")
        vm.send()
        assertEquals(listOf("+201001234567"), repo.phones)
        assertEquals("asked once per visit", true, vm.state.value.phoneAsked)
    }

    @Test fun `unticked, nothing is sent until they write another number`() = runBlocking {
        val vm = ContactViewModel(SavedStateHandle(), repo).apply { refresh() }
        vm.onDraft("سؤال")
        vm.onPhone(vm.state.value.phone.copy(same = false))
        vm.send()
        assertEquals(0, repo.ids.size)
        val syria = COUNTRIES.first { it.code == "SY" }
        vm.onPhone(vm.state.value.phone.copy(country = syria, national = "944123456"))
        // Learning the account's number again doesn't wipe what they are writing.
        repo.phone.value = "+201009999999"
        vm.send()
        assertEquals(listOf("+963944123456"), repo.phones)
    }

    @Test fun `losing the network later keeps the conversation on screen`() = runBlocking {
        val vm = ContactViewModel(SavedStateHandle(), repo).apply { refresh() }
        repo.online = false
        vm.refresh()
        assertEquals(false, vm.state.value.loadFailed)
        assertNotNull(vm.state.value.messages)
    }
}
