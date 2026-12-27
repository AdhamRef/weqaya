package com.weqaya.protect.vpn

import android.content.Context
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.guard.OpenSteps
import com.weqaya.protect.guard.RequestCenter
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Protection on a phone that will never give us its VPN permission ([VpnRefusal]).
 *
 * The phone's own Private DNS, pointed at this profile, does all the blocking. Our
 * service can't run there: Android allows it only with that permission. So the setting is
 * looked at when the app opens and every time the watchdog wakes, and that is reported.
 */
@Singleton
class SystemProtection @Inject constructor(
    @ApplicationContext private val context: Context,
    private val controller: ProtectionController,
    private val profiles: ProfileRepository,
    private val privateDns: PrivateDnsDetector,
    private val store: WeqayaStore,
    private val devices: DeviceRepository,
    private val openSteps: OpenSteps,
    private val requests: RequestCenter,
    private val messages: MessageRepository,
    private val notifications: Notifications,
) {
    private val lock = Mutex()

    /**
     * @param refused Android has just refused the VPN, so the setting may stand in for it
     *   from now on. Without that, the ordinary way, with our service, always comes first.
     * @return true when the phone's setting is protecting it alone.
     */
    suspend fun check(refused: Boolean = false): Boolean = lock.withLock {
        if (controller.serviceAlive || controller.hasConsent()) return false
        if (!refused && !(store.systemOnly.first() && store.shouldBeOn())) return false
        val profile = profiles.selectedProfile.first()
        val on = controller.state.value as? ProtectionState.On

        if (profile != null && privateDns.alreadyProtectedBySystem(profile.dnsHostname)) {
            if (on?.profile?.profileId != profile.profileId) start(profile)
            return true
        }
        if (on != null || store.systemOnly.first() && store.protectionSince.first() != null) lost(on?.profile ?: profile)
        return false
    }

    private suspend fun start(profile: Profile) {
        val since = store.protectionSince.first() ?: System.currentTimeMillis()
        store.setProtectionSince(since)
        store.setSystemOnly()
        controller.update(ProtectionState.On(profile, since, native = true))
        WatchdogWorker.schedule(context)
        VpnLog.i("protected by the phone's Private DNS, without the VPN permission")
    }

    /** The setting was changed: nothing filters now, and nobody else would notice. */
    private suspend fun lost(profile: Profile?) {
        VpnLog.w("Private DNS no longer points at us, and there is no VPN permission")
        store.setProtectionSince(null)
        controller.update(ProtectionState.Failed(StopReason.Error))
        notifications.protectionStopped()
        runCatching { devices.reportProtectionStopped(profile?.profileId, StopReason.Error) }
    }

    /** What the service's heartbeat does, at the watchdog's pace. */
    suspend fun beat() {
        val on = controller.state.value as? ProtectionState.On ?: return
        val left = runCatching { openSteps.now(nativeDns = true) }.getOrDefault(emptyList())
        val beat = runCatching { devices.sendHeartbeat(on.profile.profileId, vpnRunning = true, openSteps = left) }
            .getOrNull() as? Outcome.Ok ?: return
        beat.value.milestone?.let(notifications::milestone)
        runCatching { messages.heard(beat.value.replyAt) }
        if (beat.value.syncRequests) runCatching { requests.sync() }
    }

    /** Say why Android refused, so the team can help without asking what the phone shows. */
    suspend fun reportRefusal(refusal: VpnRefusal) {
        val profile = profiles.selectedProfile.first()
        runCatching { devices.sendHeartbeat(profile?.profileId, vpnRunning = false, openSteps = listOf(refusal.step)) }
    }
}
