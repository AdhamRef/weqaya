package com.weqaya.protect.ui.recustomize

import android.app.Application
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.R
import com.weqaya.protect.data.local.SecureStore
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.guard.BlockRelease
import com.weqaya.protect.guard.Guard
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
        override suspend fun loadSettings(nextDnsId: String) = Outcome.Ok(saved)
        override suspend fun saveSettings(nextDnsId: String, settings: ProfileSettings): Outcome<Unit> {
            saved = settings
            return Outcome.Ok(Unit)
        }
        override suspend fun loadGuides(nextDnsId: String) = Outcome.Ok(emptyList<SetupGuide>())
    }

    private val store = WeqayaStore(ApplicationProvider.getApplicationContext(), SecureStore(), Json)
    private val profiles = FakeProfiles(ProfileSettings(categories = listOf("porn", "gambling"), services = listOf("tiktok")))
    private var serverNow: Long? = 1_000_000L
    private val release = BlockRelease(store).apply { clock = { serverNow } }
    private val tiktok = BlockItem(BlockItem.Kind.App, "tiktok")

    @Before fun setUp() = Dispatchers.setMain(Dispatchers.Unconfined)

    @After fun tearDown() = Dispatchers.resetMain()

    /** DataStore outlives a test, so each one sets the state it starts from. */
    private suspend fun open(committed: Boolean = true): RecustomizeViewModel {
        store.setLocked(committed)
        if (committed) store.setProtectionSince(1L)
        return RecustomizeViewModel(profiles, release, store).also { vm ->
            vm.until { !it.loading && it.blocksLocked == committed && it.pending.isEmpty() }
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

        serverNow = 1_000_000L + Guard.COOLDOWN_MS - 1
        vm.toggleService("tiktok", false)
        vm.finishOff()
        vm.until { it.askMessage == R.string.stop_too_early }
        assertTrue("tiktok" in profiles.saved.services)

        serverNow = 1_000_000L + Guard.COOLDOWN_MS
        vm.toggleCategory("dating", true) // an unsaved edit must survive, unsaved
        vm.until { !it.askBusy }
        vm.finishOff()
        vm.until { it.asking == null && it.pending.isEmpty() }
        assertFalse("tiktok" in profiles.saved.services)
        assertTrue("gambling" in profiles.saved.categories)
        assertFalse("dating" in profiles.saved.categories)
        assertTrue("dating" in vm.state.value.settings!!.categories)
    }

    @Test fun `no server clock, no request`() = runBlocking {
        val vm = open()
        serverNow = null
        vm.toggleCategory("gambling", false)
        vm.requestOff()
        vm.until { it.askMessage == R.string.stop_need_internet }
        assertTrue(release.pending.first().isEmpty())
    }

    @Test fun `keeping the block cancels the request`() = runBlocking {
        val vm = open()
        vm.toggleService("tiktok", false)
        vm.requestOff()
        vm.until { it.pending.size == 1 && it.asking == null }
        vm.toggleService("tiktok", false)
        vm.keepBlock()
        vm.until { it.pending.isEmpty() && it.asking == null }
        assertEquals(Guard.ReleaseResult.NotRequested, release.check("p1", tiktok))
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

    @Test fun `a request dies with its block or its commitment`() = runBlocking {
        open()
        release.request("p1", tiktok)
        release.prune("p1", ProfileSettings())
        assertTrue(release.pending.first().isEmpty())
        release.request("p1", tiktok)
        store.setLocked(true)
        assertTrue(release.pending.first().isEmpty())
    }
}
