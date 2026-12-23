package com.weqaya.protect.guard

import android.content.Context
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.ReviewDraft
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.ReviewStatus
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.ReviewRepository
import com.weqaya.protect.vpn.Notifications
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.VpnLog
import com.weqaya.protect.vpn.WatchdogWorker
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Asking to stop protection or delete the account, and acting on the answer.
 *
 * The way out of the commitment: the person writes why, someone on our side reads it
 * and answers, and the answer is applied here, whether the app is open or not. The
 * heartbeat says when one is waiting; opening the app checks too.
 */
@Singleton
class RequestCenter @Inject constructor(
    @ApplicationContext private val context: Context,
    private val reviews: ReviewRepository,
    private val auth: AuthRepository,
    private val store: WeqayaStore,
    private val guard: Guard,
    private val controller: ProtectionController,
    private val notifications: Notifications,
) {
    /**
     * Its own scope: applying an approval stops the service and the watchdog, which
     * are the very things that may have asked, and the work must outlive them.
     */
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val lock = Mutex()

    private val _state = MutableStateFlow(Reviews())
    val state: StateFlow<Reviews> = _state.asStateFlow()

    /** Fetch the latest and apply anything new. */
    suspend fun sync(): Outcome<Reviews> = run { reviews.load() }

    suspend fun send(draft: ReviewDraft): Outcome<Reviews> = run { reviews.send(draft) }.also {
        // Protection may be off already (asking only to remove the app); then nothing
        // but the watchdog is awake to hear the answer.
        if (it is Outcome.Ok) WatchdogWorker.schedule(context)
    }

    suspend fun cancel(kind: ReviewKind): Outcome<Reviews> = run { reviews.cancel(kind) }

    private suspend fun run(call: suspend () -> Outcome<Reviews>): Outcome<Reviews> = scope.async {
        lock.withLock {
            // Signed out while waiting for the lock: nothing left to ask about.
            if (!auth.isSignedIn.first()) return@withLock Outcome.Failure.Auth
            call().also { if (it is Outcome.Ok) take(it.value) }
        }
    }.await()

    private suspend fun take(now: Reviews) {
        if (now.accountDeleted) {
            VpnLog.i("account deleted — letting go")
            letGo(allowUninstall = true)
            now.of(ReviewKind.Delete)?.let { reviews.acknowledge(it) }
            auth.signOut()
            _state.value = Reviews()
            notifications.accountDeleted()
            return
        }

        _state.value = now
        store.setReviewOpen(now.requests.any { it.status == ReviewStatus.Pending })

        now.requests.filter { it.answeredAt != null && !it.delivered }.forEach { request ->
            // Handled before but never confirmed (the network dropped): only confirm.
            // Applying it twice could stop protection the person has turned back on.
            val key = request.answerKey ?: return@forEach
            if (key !in store.handledAnswers()) {
                if (request.kind == ReviewKind.Stop && request.status == ReviewStatus.Approved) {
                    letGo(request.allowUninstall)
                }
                store.markHandled(key)
                notifications.answered(request)
            }
            reviews.acknowledge(request)
        }
    }

    private suspend fun letGo(allowUninstall: Boolean) {
        guard.release(allowUninstall)
        // Cleared here too: the service only does it when it was running.
        store.setProtectionSince(null)
        when (controller.state.value) {
            // Asking a service that isn't running to stop would start it, and Android
            // kills an app whose service starts without a notification.
            is ProtectionState.On, ProtectionState.Connecting -> controller.stop(userInitiated = true)
            else -> controller.update(ProtectionState.Off)
        }
        WatchdogWorker.cancel(context)
    }
}
