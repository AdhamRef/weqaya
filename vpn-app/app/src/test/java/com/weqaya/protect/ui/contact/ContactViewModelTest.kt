package com.weqaya.protect.ui.contact

import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.repository.MessageRepository
import kotlinx.coroutines.Dispatchers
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
        val stored = mutableListOf<Message>()
        var online = true
        override val unread = flowOf(false)
        override suspend fun open(): Outcome<List<Message>> = if (online) Outcome.Ok(stored.toList()) else Outcome.Failure.Network
        override suspend fun send(id: String, topic: MessageTopic?, text: String): Outcome<List<Message>> {
            ids += id
            if (!online) return Outcome.Failure.Network
            stored += Message(id, false, text, topic, 1L)
            return Outcome.Ok(stored.toList())
        }
        override suspend fun volunteer(ways: List<String>, note: String): Outcome<Unit> = Outcome.Ok(Unit)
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

    @Test fun `losing the network later keeps the conversation on screen`() = runBlocking {
        val vm = ContactViewModel(SavedStateHandle(), repo).apply { refresh() }
        repo.online = false
        vm.refresh()
        assertEquals(false, vm.state.value.loadFailed)
        assertNotNull(vm.state.value.messages)
    }
}
