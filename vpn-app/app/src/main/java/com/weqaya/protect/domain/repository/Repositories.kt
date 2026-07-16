package com.weqaya.protect.domain.repository

import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.StopReason
import kotlinx.coroutines.flow.Flow

/**
 * Repository contracts. The domain layer depends on these; the data layer
 * implements them. That inversion is what lets the VPN engine and every
 * ViewModel be written and tested without Retrofit, Android, or a live backend
 * — and what will let the iOS port reuse this layer's shape unchanged.
 */

interface AuthRepository {
    /** Emits false once the token is cleared, so the UI can leave immediately. */
    val isSignedIn: Flow<Boolean>

    val account: Flow<Account?>

    suspend fun login(phone: String, password: String): Outcome<Account>

    /**
     * Clear the token and every trace of the session. Local-only: the token is
     * stateless, so there is no server call to make and no failure mode.
     */
    suspend fun signOut()
}

interface ProfileRepository {
    /** Last known profiles, served from disk so the home screen never blocks. */
    val cachedProfiles: Flow<List<Profile>>

    /** The profile this device protects with, once chosen. */
    val selectedProfile: Flow<Profile?>

    suspend fun refresh(): Outcome<List<Profile>>

    suspend fun select(profile: Profile)
}

/**
 * Device-state reporting. Every method is intentionally fire-and-forget from the
 * caller's perspective: telemetry must never be able to stop protection.
 */
interface DeviceRepository {
    /** Stable per-install id. Random — never a hardware identifier. */
    suspend fun deviceId(): String

    /**
     * True when the system will let us run unrestricted in the background.
     *
     * On the interface rather than the implementation because the home screen
     * needs it to decide whether to nag — and reaching for the concrete class to
     * get it would quietly undo the point of this layer.
     */
    fun isBatteryOptimizationDisabled(): Boolean

    /** @return the server's requested interval until the next beat, if it gave one. */
    suspend fun sendHeartbeat(nextDnsId: String?, vpnRunning: Boolean): Outcome<Long?>

    suspend fun reportProtectionStopped(nextDnsId: String?, reason: StopReason): Outcome<Unit>

    /** Epoch millis of the last successful heartbeat, for the dashboard's "آخر مزامنة". */
    val lastSyncAt: Flow<Long?>
}
