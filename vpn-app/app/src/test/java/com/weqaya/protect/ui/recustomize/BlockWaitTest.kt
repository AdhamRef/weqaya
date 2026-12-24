package com.weqaya.protect.ui.recustomize

import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.job
import android.app.Application
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.R
import com.weqaya.protect.data.local.SecureStore
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.OffResult
import com.weqaya.protect.domain.model.OffStep
import com.weqaya.protect.domain.model.PendingOff
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.SavedSettings
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.blockItemOf
import com.weqaya.protect.domain.model.blocks
import com.weqaya.protect.domain.model.keepingBlocksOf
import com.weqaya.protect.domain.model.key
import com.weqaya.protect.domain.model.with
import com.weqaya.protect.domain.repository.ProfileRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.json.Json
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

private const val WAIT = 72L * 60 * 60 * 1000

/** While committed, adding a block is instant and taking one away waits. */
@OptIn(ExperimentalCoroutinesApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class BlockWaitTest {

    private class FakeProfiles(var saved: ProfileSettings) : ProfileRepository {
        private val profile = Profile("p1", "p1.dns.nextdns.io", "حمايتي")
        override val cachedProfiles = MutableStateFlow(listOf(profile))
        override val selectedProfile = MutableStateFlow<Profile?>(profile)
        override suspend fun refresh() = Outcome.Ok(listOf(profile))
        override suspend fun select(profile: Profile) = Unit
        var locks = emptySet<BlockItem>()

        /** The server's side: whether blocks wait, its requests, and its clock (null: unreachable). */
        var held = true
        val requests = mutableMapOf<BlockItem, Long>()
        var now: Long? = 0L
        private fun waits() = requests.map { (item, at) -> PendingOff(item, System.currentTimeMillis() + at + WAIT - (now ?: 0)) }

        override suspend fun loadSettings(nextDnsId: String) = Outcome.Ok(SavedSettings(saved, locks, held, waits()))
        override suspend fun changeBlock(nextDnsId: String, item: BlockItem, step: OffStep): Outcome<OffResult> {
            val now = now ?: return Outcome.Failure.Network
            when (step) {
                OffStep.Request -> requests.putIfAbsent(item, now)
                OffStep.Keep -> requests.remove(item)
                OffStep.Finish -> {
                    if ((requests[item] ?: now) + WAIT > now) return Outcome.Ok(OffResult(off = false, tooEarly = true))
                    saved = saved.with(item, false)
                    requests.remove(item)
                }
            }
            return Outcome.Ok(OffResult(off = !saved.blocks(item), waits = waits()))
        }
        override suspend fun lockBlocks(nextDnsId: String, items: Set<BlockItem>): Outcome<Set<BlockItem>> {
            locks = locks + items
            requests.keys.removeAll(items)
            return Outcome.Ok(locks)
        }
        override suspend fun saveSettings(nextDnsId: String, settings: ProfileSettings): Outcome<ProfileSettings> {
            saved = if (held) settings.keepingBlocksOf(saved) else settings
            return Outcome.Ok(saved)
        }
        override suspend fun loadGuides(nextDnsId: String) = Outcome.Ok(emptyList<SetupGuide>())
    }

    private val store = WeqayaStore(ApplicationProvider.getApplicationContext(), SecureStore(), Json)
    private val profiles = FakeProfiles(ProfileSettings(categories = listOf("porn", "gambling"), services = listOf("tiktok")))
    private val tiktok = BlockItem(BlockItem.Kind.App, "tiktok")

    @Before fun setUp() = Dispatchers.setMain(Dispatchers.Unconfined)

    private val opened = mutableListOf<RecustomizeViewModel>()
    private fun screen() = RecustomizeViewModel(profiles, store).also { opened += it }

    /**
     * Each screen ends with its test. Left running, its writes would wait for the main
     * thread that the next test is blocking, and the store would wait behind them.
     */
    @After fun tearDown() {
        runBlocking { opened.forEach { it.viewModelScope.coroutineContext.job.cancelAndJoin() } }
        Dispatchers.resetMain()
    }

    /** DataStore outlives a test, so each one sets the state it starts from. */
    private suspend fun open(committed: Boolean = true): RecustomizeViewModel {
        store.setLocked(committed)
        if (committed) store.setProtectionSince(1L)
        profiles.held = committed
        return screen().also { vm ->
            vm.until { !it.loading && it.blocksLocked == committed }
        }
    }

    private suspend fun RecustomizeViewModel.until(ready: (RecustomizeUiState) -> Boolean) =
        withTimeout(5_000) { state.first(ready) }

    @Test fun `adding a block is instant, and undoing it before saving too`() = runBlocking {
        val vm = open()
        vm.toggleService("netflix", true)
        vm.toggleService("netflix", false)
        assertFalse(vm.state.value.dirty)
        vm.toggleService("netflix", true)
        vm.save()
        vm.until { it.saved }
        assertTrue("netflix" in profiles.saved.services)
    }

    @Test fun `switching a saved block off waits the full period`() = runBlocking {
        val vm = open()
        vm.toggleService("tiktok", false)
        assertEquals(tiktok, vm.state.value.asking)
        assertFalse(vm.state.value.dirty)
        vm.requestOff()
        vm.until { it.pending.size == 1 && it.asking == null }

        profiles.now = WAIT - 1
        vm.toggleService("tiktok", false)
        vm.finishOff()
        vm.until { it.askMessage == R.string.stop_too_early }
        assertTrue("tiktok" in profiles.saved.services)

        profiles.now = WAIT
        vm.toggleCategory("dating", true) // an unsaved edit must survive, unsaved
        vm.until { !it.askBusy }
        vm.finishOff()
        vm.until { it.asking == null && it.pending.isEmpty() }
        assertFalse("tiktok" in profiles.saved.services)
        assertTrue("gambling" in profiles.saved.categories)
        assertFalse("dating" in profiles.saved.categories)
        assertTrue("dating" in vm.state.value.settings!!.categories)
    }

    @Test fun `no internet, no request`() = runBlocking {
        val vm = open()
        profiles.now = null
        vm.toggleCategory("gambling", false)
        vm.requestOff()
        vm.until { it.askMessage == R.string.stop_need_internet }
        assertTrue(profiles.requests.isEmpty())
    }

    @Test fun `keeping the block cancels the request`() = runBlocking {
        val vm = open()
        vm.toggleService("tiktok", false)
        vm.requestOff()
        vm.until { it.pending.size == 1 && it.asking == null }
        vm.toggleService("tiktok", false)
        vm.keepBlock()
        vm.until { it.pending.isEmpty() && it.asking == null }
        assertTrue(profiles.requests.isEmpty())
    }

    @Test fun `an unlocked app switches off at once`() = runBlocking {
        val vm = open(committed = false)
        vm.toggleService("tiktok", false)
        vm.save()
        vm.until { it.saved }
        assertFalse("tiktok" in profiles.saved.services)
    }

    @Test fun `locking between the edit and the save keeps the block`() = runBlocking {
        val vm = open(committed = false)
        vm.toggleService("tiktok", false)
        store.setProtectionSince(1L)
        store.setLocked(true)
        vm.until { it.blocksLocked }
        vm.save()
        vm.until { it.saved }
        assertTrue("tiktok" in profiles.saved.services)
        assertTrue("tiktok" in vm.state.value.settings!!.services)
    }

    @Test fun `a block locked for good has no wait to start, and drops one under way`() = runBlocking {
        val vm = open()
        vm.toggleService("tiktok", false)
        vm.requestOff()
        vm.until { it.pending.size == 1 && it.asking == null }

        vm.openLock(BlockItem.Kind.App)
        vm.chooseLock(tiktok)
        vm.lockForGood() // not before they say they understand
        assertTrue(profiles.locks.isEmpty())
        vm.understandLock(true)
        vm.lockForGood()
        vm.until { tiktok in it.locks && it.locking == null && it.pending.isEmpty() }

        assertTrue(vm.state.value.lockable(BlockItem.Kind.App).isEmpty())
        vm.toggleService("tiktok", false)
        assertEquals(tiktok, vm.state.value.asking)
        vm.requestOff()
        vm.until { it.asking == null }
        assertTrue(profiles.requests.isEmpty())
        assertTrue("tiktok" in vm.state.value.settings!!.services)
    }

    @Test fun `a lock holds even before protection was ever on`() = runBlocking {
        profiles.locks = setOf(tiktok)
        val vm = open(committed = false)
        vm.toggleService("tiktok", false)
        assertFalse(vm.state.value.dirty)
    }

    @Test fun `a lock we opened is noticed on coming back`() = runBlocking {
        profiles.locks = setOf(tiktok)
        val vm = open()
        profiles.locks = emptySet()
        profiles.saved = profiles.saved.copy(services = emptyList())
        vm.refresh()
        vm.until { it.locks.isEmpty() && "tiktok" !in it.settings!!.services }
        Unit
    }

    @Test fun `block names match the server's`() {
        assertEquals("app:tiktok", tiktok.key)
        assertEquals(BlockItem(BlockItem.Kind.Site, "a.com"), blockItemOf("site:a.com"))
        assertEquals(null, blockItemOf("new-kind:x"))
    }

    @Test fun `a second phone waits too, and sees the first one's request`() = runBlocking {
        store.setLocked(false) // nothing was ever on here
        profiles.requests[tiktok] = 0L
        val vm = screen()
        vm.until { !it.loading && it.pending.size == 1 }
        assertTrue(vm.state.value.blocksLocked)
        vm.toggleService("tiktok", false)
        assertEquals(tiktok, vm.state.value.asking)
        assertFalse(vm.state.value.dirty)
        vm.finishOff()
        vm.until { it.askMessage == R.string.stop_too_early }
        assertTrue("tiktok" in profiles.saved.services)
    }

    @Test fun `a block the server kept on shows as on`() = runBlocking {
        val vm = open(committed = false)
        profiles.held = true // protection came on elsewhere since this page loaded
        vm.toggleService("tiktok", false)
        vm.save()
        vm.until { it.saved }
        assertTrue("tiktok" in vm.state.value.settings!!.services)
    }

    @Test fun `a request from an older version starts its wait on the server`() = runBlocking {
        store.setLocked(true)
        store.setProtectionSince(1L)
        store.putOldPendingOff("""[{"profileId":"p1","item":{"kind":"App","id":"tiktok"},"requestedAt":5}]""")
        val vm = screen()
        vm.until { it.pending.singleOrNull()?.item == tiktok }
        withTimeout(5_000) { while (store.oldPendingOff("p1").isNotEmpty()) kotlinx.coroutines.delay(10) }
        assertEquals(0L, profiles.requests[tiktok]) // the server's time, not the phone's
    }
}
