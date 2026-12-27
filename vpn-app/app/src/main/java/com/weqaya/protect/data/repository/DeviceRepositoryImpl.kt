package com.weqaya.protect.data.repository

import android.content.Context
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.DeviceRequest
import com.weqaya.protect.data.remote.HeartbeatRequest
import com.weqaya.protect.data.remote.JourneyEvent
import com.weqaya.protect.data.remote.ProtectionStoppedRequest
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.remote.apiCall
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.map
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.repository.Beat
import com.weqaya.protect.domain.repository.DeviceRepository
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class DeviceRepositoryImpl @Inject constructor(
    @ApplicationContext private val context: Context,
    private val api: WeqayaApi,
    private val store: WeqayaStore,
    private val json: Json,
) : DeviceRepository {

    override suspend fun deviceId(): String = store.deviceId()

    override val lastSyncAt: Flow<Long?> = store.lastSyncAt

    override val locked: Flow<Boolean> = store.locked

    override val onboarded: Flow<Boolean> = store.onboarded

    override suspend fun markOnboarded() = store.setOnboarded()

    /**
     * The device facts we report.
     *
     * This is the entire set, and it is chosen to be the minimum that lets
     * support answer "why did protection stop on this phone?" — manufacturer and
     * model because the answer is usually the ROM (Infinix/Tecno/Xiaomi kill
     * background services), and the battery-optimisation flag because that is
     * the fix we'd tell them to apply. No advertising id, no IMEI, no serial:
     * none of them would help, and all of them would be tracking identifiers.
     * [deviceName] adds the name people know the phone by.
     */
    private fun describe() = Triple(
        Build.VERSION.RELEASE ?: Build.VERSION.SDK_INT.toString(),
        Build.MANUFACTURER ?: "unknown",
        Build.MODEL ?: "unknown",
    )

    /** The name in the phone's own settings, "Galaxy A15" say: people know that, not "SM-A155F". */
    private fun deviceName(): String? =
        runCatching { Settings.Global.getString(context.contentResolver, Settings.Global.DEVICE_NAME) }
            .getOrNull()?.trim()?.takeIf { it.isNotEmpty() }

    override suspend fun introduce(): Outcome<Unit> {
        val (version, manufacturer, model) = describe()
        val events = store.journey()
        val result = apiCall(json) { api.device(DeviceRequest(store.deviceId(), version, manufacturer, model, deviceName(), events)) }
        if (result is Outcome.Ok) store.forgetJourney(events)
        return result
    }

    /** Sent at once: the heartbeat only runs with protection, and this is mostly about before. */
    override suspend fun note(kind: String, detail: String) {
        store.addJourney(JourneyEvent(kind, detail, System.currentTimeMillis()))
        introduce()
    }

    /**
     * True when the system will let us run unrestricted in the background.
     *
     * Reported (not enforced) so the dashboard can explain a device that keeps
     * going quiet, and so we can tell which ROMs need the exemption prompt.
     */
    override fun isBatteryOptimizationDisabled(): Boolean {
        val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return false
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    override suspend fun sendHeartbeat(nextDnsId: String?, vpnRunning: Boolean, openSteps: List<String>): Outcome<Beat> {
        val (version, manufacturer, model) = describe()
        val events = store.journey()
        val result = apiCall(json) {
            api.heartbeat(
                HeartbeatRequest(
                    deviceId = store.deviceId(),
                    nextDnsId = nextDnsId,
                    vpnRunning = vpnRunning,
                    // The field name says "enabled", meaning the optimisation is
                    // ON — i.e. the system IS restricting us, which is the
                    // problem state. That's the inverse of the exemption check.
                    batteryOptimizationEnabled = !isBatteryOptimizationDisabled(),
                    androidVersion = version,
                    manufacturer = manufacturer,
                    model = model,
                    name = deviceName(),
                    openSteps = openSteps,
                    events = events,
                ),
            )
        }
        var milestone: Int? = null
        if (result is Outcome.Ok) {
            store.markSynced(System.currentTimeMillis())
            store.forgetJourney(events)
            result.value.token?.let { store.saveToken(it) }
            val days = result.value.days
            if (nextDnsId != null && days != null) milestone = store.saveDays(nextDnsId, days.total, days.week)
        }
        return result.map { Beat(it.nextHeartbeatMs, it.syncRequests, it.replyAtMs, milestone) }
    }

    override suspend fun reportProtectionStopped(
        nextDnsId: String?,
        reason: StopReason,
    ): Outcome<Unit> {
        val (version, manufacturer, model) = describe()
        return apiCall(json) {
            api.protectionStopped(
                ProtectionStoppedRequest(
                    deviceId = store.deviceId(),
                    nextDnsId = nextDnsId,
                    reason = reason.wire,
                    androidVersion = version,
                    manufacturer = manufacturer,
                    model = model,
                    name = deviceName(),
                ),
            )
        }.map { }
    }
}
