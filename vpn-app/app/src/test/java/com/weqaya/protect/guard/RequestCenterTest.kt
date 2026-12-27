package com.weqaya.protect.guard

import android.app.Application
import android.app.NotificationManager
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.data.local.SecureStore
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountEdit
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.QuestionnaireResult
import com.weqaya.protect.domain.model.ReviewDraft
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.ReviewStatus
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.ReviewRepository
import com.weqaya.protect.vpn.Notifications
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.WeqayaVpnService
import com.weqaya.protect.vpn.shouldAskForAnswer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** Nothing stops without an approval, and an approval is applied exactly once. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [32], application = Application::class)
class RequestCenterTest {

    private class FakeReviews(var answer: Outcome<Reviews>) : ReviewRepository {
        val acknowledged = mutableListOf<String?>()
        override suspend fun load() = answer
        override suspend fun send(draft: ReviewDraft) = answer
        override suspend fun cancel(kind: ReviewKind) = answer
        override suspend fun acknowledge(request: ReviewRequest): Outcome<Reviews> {
            acknowledged += request.answerKey
            return Outcome.Failure.Network
        }
    }

    private class FakeAuth : AuthRepository {
        override val isSignedIn = MutableStateFlow(true)
        override val account = MutableStateFlow<Account?>(null)
        override suspend fun login(phone: String, password: String) = Outcome.Failure.Unknown
        override suspend fun register(name: String, phone: String, password: String, answers: QuestionnaireResult) = Outcome.Failure.Unknown
        override suspend fun update(edit: AccountEdit) = Outcome.Failure.Unknown
        override suspend fun signOut() { isSignedIn.value = false }
    }

    private val app: Application = ApplicationProvider.getApplicationContext()
    private val store = WeqayaStore(app, SecureStore(), Json)
    private val controller = ProtectionController(app)
    private val reviews = FakeReviews(Outcome.Ok(Reviews()))
    private val auth = FakeAuth()
    private val guard = Guard(app, store, GuardOverlay(app))
    private val center = RequestCenter(app, reviews, auth, store, guard, controller, Notifications(app))

    private var ids = 0
    private fun request(status: ReviewStatus, at: Long? = 10L, kind: ReviewKind = ReviewKind.Stop) =
        ReviewRequest("${javaClass.simpleName}-${System.nanoTime()}-${ids++}", kind, status, answeredAt = at, reply = "رد")

    private fun given(vararg r: ReviewRequest, deleted: Boolean = false) {
        reviews.answer = Outcome.Ok(Reviews(r.toList(), deleted))
    }

    private fun stopsAsked(): Int {
        var n = 0
        while (true) if ((shadowOf(app).nextStartedService ?: return n).action == WeqayaVpnService.ACTION_STOP) n++
    }

    private fun notifications() = shadowOf(app.getSystemService(NotificationManager::class.java)).size()

    @Before fun setUp() = runBlocking {
        Notifications(app).ensureChannels()
        store.setLocked(true)
        store.setProtectionSince(1L)
        controller.update(ProtectionState.On(Profile("p", "p.dns.nextdns.io", "حمايتي"), 1L))
    }

    @Test fun `waiting changes nothing`() = runBlocking {
        given(request(ReviewStatus.Pending, at = null))
        center.sync()
        assertTrue(store.locked.first())
        assertTrue(store.reviewOpen.first())
        assertEquals(0, stopsAsked())
        assertEquals(0, notifications())
    }

    @Test fun `a refusal keeps protection and tells them`() = runBlocking {
        given(request(ReviewStatus.Declined))
        center.sync()
        assertTrue(store.locked.first())
        assertEquals(0, stopsAsked())
        assertEquals(1, notifications())
    }

    @Test fun `an approval stops protection once, even if we could not confirm it`() = runBlocking {
        val r = request(ReviewStatus.Approved)
        given(r)
        center.sync()
        assertFalse(store.locked.first())
        assertNull(store.protectionSince.first())
        assertEquals(1, stopsAsked())
        assertEquals(1, notifications())

        // They turn it back on; the server still thinks the answer is undelivered.
        store.setLocked(true)
        center.sync()
        assertTrue(store.locked.first())
        assertEquals(0, stopsAsked())
        assertEquals(listOf(r.answerKey, r.answerKey), reviews.acknowledged)
    }

    @Test fun `a release takes old reminders away`() = runBlocking {
        Notifications(app).apply { protectionStopped(); finishSetup() }
        assertEquals(2, notifications())
        given(request(ReviewStatus.Approved))
        center.sync()
        assertEquals(1, notifications())
    }

    @Test fun `a phone whose protection is down still asks for its answer`() {
        assertTrue(shouldAskForAnswer(requestOpen = false, locked = true, running = false))
        assertTrue(shouldAskForAnswer(requestOpen = true, locked = false, running = false))
        assertFalse(shouldAskForAnswer(requestOpen = false, locked = true, running = true))
        assertFalse(shouldAskForAnswer(requestOpen = false, locked = false, running = false))
    }

    @Test fun `an approval does not start a service that is not running`() = runBlocking {
        controller.update(ProtectionState.Off)
        given(request(ReviewStatus.Approved))
        center.sync()
        assertFalse(store.locked.first())
        assertEquals(0, stopsAsked())
    }

    @Test fun `an approval reaches a service still bringing a lost tunnel back`() = runBlocking {
        controller.update(ProtectionState.Failed(StopReason.Revoked))
        controller.serviceAlive = true
        given(request(ReviewStatus.Approved))
        center.sync()
        assertFalse(guard.locked)
        assertEquals(1, stopsAsked())
    }

    @Test fun `a message then a decision are two answers`() = runBlocking {
        val message = request(ReviewStatus.Pending, at = 10L)
        given(message)
        center.sync()
        assertTrue(store.locked.first())
        given(message.copy(status = ReviewStatus.Approved, answeredAt = 20L))
        center.sync()
        assertFalse(store.locked.first())
        assertEquals(1, stopsAsked())
    }

    @Test fun `a deleted account lets go of everything and signs out`() = runBlocking {
        given(request(ReviewStatus.Approved, kind = ReviewKind.Delete), deleted = true)
        center.sync()
        assertFalse(store.locked.first())
        assertFalse(auth.isSignedIn.value)
        assertEquals(1, stopsAsked())
        assertEquals(1, notifications())
    }

    @Test fun `no connection changes nothing`() = runBlocking {
        reviews.answer = Outcome.Failure.Network
        assertEquals(Outcome.Failure.Network, center.sync())
        assertTrue(store.locked.first())
        assertEquals(0, stopsAsked())
    }
}
