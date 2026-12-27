package com.weqaya.protect.ui.volunteer

import androidx.lifecycle.SavedStateHandle
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.repository.MessageRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
class VolunteerViewModelTest {
    private class Fake : MessageRepository {
        val offers = mutableListOf<Pair<List<String>, String>>()
        val phones = mutableListOf<String>()
        override val phone = flowOf("+201001234567")
        var online = true
        override val unread = flowOf(false)
        override suspend fun open(): Outcome<List<Message>> = Outcome.Ok(emptyList())
        override suspend fun send(id: String, topic: MessageTopic?, text: String, phone: String): Outcome<List<Message>> = open()
        override suspend fun volunteer(ways: List<String>, note: String, phone: String): Outcome<Unit> {
            if (!online) return Outcome.Failure.Network
            offers += ways to note
            phones += phone
            return Outcome.Ok(Unit)
        }
        override suspend fun check() = Unit
        override suspend fun heard(replyAt: Long?) = Unit
    }

    private val repo = Fake()

    @Before fun setUp() = Dispatchers.setMain(Dispatchers.Unconfined)
    @After fun tearDown() = Dispatchers.resetMain()

    @Test fun `the way tapped on Home is already picked, and is sent`() {
        val vm = VolunteerViewModel(SavedStateHandle(mapOf("way" to "setup")), repo)
        vm.onWay("tech")
        vm.onNote(" مساءً ")
        vm.send()
        assertTrue(vm.state.value.sent)
        assertEquals(listOf(listOf("setup", "tech") to "مساءً"), repo.offers)
        assertEquals(listOf("+201001234567"), repo.phones)
    }

    @Test fun `an empty offer isn't sent`() {
        val vm = VolunteerViewModel(SavedStateHandle(), repo)
        vm.send()
        assertFalse(vm.state.value.sent)
        assertTrue(repo.offers.isEmpty())
    }

    @Test fun `a failure says so and keeps the answers`() {
        repo.online = false
        val vm = VolunteerViewModel(SavedStateHandle(mapOf("way" to "tech")), repo)
        vm.send()
        assertFalse(vm.state.value.sent)
        assertNotNull(vm.state.value.errorRes)
        assertEquals(setOf("tech"), vm.state.value.ways)
    }
}
