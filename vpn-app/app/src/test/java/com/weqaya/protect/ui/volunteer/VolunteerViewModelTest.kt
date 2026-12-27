package com.weqaya.protect.ui.volunteer

import androidx.lifecycle.SavedStateHandle
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.model.VolunteerOffer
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
        val offers = mutableListOf<VolunteerOffer>()
        val phones = mutableListOf<String>()
        override val phone = flowOf("+201001234567")
        var online = true
        override val unread = flowOf(false)
        override suspend fun open(): Outcome<List<Message>> = Outcome.Ok(emptyList())
        override suspend fun send(id: String, topic: MessageTopic?, text: String, phone: String): Outcome<List<Message>> = open()
        override suspend fun volunteer(offer: VolunteerOffer, phone: String): Outcome<Unit> {
            if (!online) return Outcome.Failure.Network
            offers += offer
            phones += phone
            return Outcome.Ok(Unit)
        }
        override suspend fun check() = Unit
        override suspend fun heard(replyAt: Long?) = Unit
    }

    private val repo = Fake()

    @Before fun setUp() = Dispatchers.setMain(Dispatchers.Unconfined)
    @After fun tearDown() = Dispatchers.resetMain()

    private val full = VolunteerOffer(ways = listOf("setup"), age = "25-34", occupation = "employee", job = " مدرس ", hours = "1-3")

    private fun model(offer: VolunteerOffer) = VolunteerViewModel(SavedStateHandle(), repo).apply { onOffer(offer) }

    @Test fun `the way tapped on Home is already picked, and three pages send it all`() {
        val vm = VolunteerViewModel(SavedStateHandle(mapOf("way" to "setup")), repo)
        assertEquals(listOf("setup"), vm.state.value.offer.ways)
        vm.onOffer(full.copy(skills = listOf("design"), city = " القاهرة "))
        repeat(3) { vm.next() }
        assertTrue(vm.state.value.sent)
        assertEquals(listOf(full.copy(job = "مدرس", skills = listOf("design"), city = "القاهرة")), repo.offers)
        assertEquals(listOf("+201001234567"), repo.phones)
    }

    @Test fun `a page waits for what it needs, and only that`() {
        val vm = model(VolunteerOffer())
        vm.next()
        assertEquals(VolunteerStep.Ways, vm.state.value.step)
        vm.onOffer(full.copy(job = " ", hours = ""))
        vm.next()
        vm.next()
        assertEquals("their work is asked", VolunteerStep.About, vm.state.value.step)
        vm.onOffer(full.copy(occupation = "student", job = "", hours = ""))
        vm.next()
        assertEquals("studies are optional", VolunteerStep.Skills, vm.state.value.step)
        vm.next()
        assertTrue(repo.offers.isEmpty())
        vm.onOffer(vm.state.value.offer.copy(hours = "lt1"))
        vm.next()
        assertTrue("skills are optional", vm.state.value.sent)
    }

    @Test fun `words for an answer they changed aren't sent`() {
        val vm = model(full.copy(note = "فكرة", occupation = "home", job = "مدرس"))
        repeat(3) { vm.next() }
        assertEquals("" to "", repo.offers.single().let { it.note to it.job })
    }

    @Test fun `back walks the pages, keeps the answers, then leaves`() {
        val vm = model(full)
        repeat(2) { vm.next() }
        assertTrue(vm.back())
        assertTrue(vm.back())
        assertEquals(VolunteerStep.Ways, vm.state.value.step)
        assertEquals("25-34", vm.state.value.offer.age)
        assertFalse(vm.back())
    }

    @Test fun `a failure says so and keeps the answers`() {
        repo.online = false
        val vm = model(full)
        repeat(3) { vm.next() }
        assertFalse(vm.state.value.sent)
        assertNotNull(vm.state.value.errorRes)
        assertEquals(full, vm.state.value.offer)
    }
}
