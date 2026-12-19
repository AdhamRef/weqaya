package com.weqaya.protect.domain.repository

import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountDeletion
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.QuestionnaireResult
import com.weqaya.protect.domain.model.SetupGuide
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
     * Create a new account from the questionnaire and sign in. The server also
     * provisions the NextDNS profile, so on success the profiles endpoint will
     * return it — the caller signs in exactly as it does after [login].
     */
    suspend fun register(
        name: String,
        phone: String,
        password: String,
        answers: QuestionnaireResult,
    ): Outcome<Account>

    /**
     * Clear the token and every trace of the session. Local-only: the token is
     * stateless, so there is no server call to make and no failure mode.
     */
    suspend fun signOut()

    /** The pending account deletion, or null when none was requested. */
    suspend fun deletionStatus(): Outcome<AccountDeletion?>

    /** Ask to delete the account; it runs after a waiting period. */
    suspend fun requestDeletion(): Outcome<AccountDeletion?>

    /** Keep the account: cancel a pending deletion. */
    suspend fun cancelDeletion(): Outcome<Unit>
}

interface ProfileRepository {
    /** Last known profiles, served from disk so the home screen never blocks. */
    val cachedProfiles: Flow<List<Profile>>

    /** The profile this device protects with, once chosen. */
    val selectedProfile: Flow<Profile?>

    suspend fun refresh(): Outcome<List<Profile>>

    suspend fun select(profile: Profile)

    /** Load a profile's current NextDNS settings for the in-app editor. */
    suspend fun loadSettings(nextDnsId: String): Outcome<ProfileSettings>

    /** Save edited settings back. Locked protections are re-forced server-side. */
    suspend fun saveSettings(nextDnsId: String, settings: ProfileSettings): Outcome<Unit>

    /** Every device's setup tutorial for this profile (the "تركيب" screen). */
    suspend fun loadGuides(nextDnsId: String): Outcome<List<SetupGuide>>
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

    /**
     * The commitment lock: protection cannot be switched off from within the
     * app. On by default, and there is no way back to false by design — so this
     * is an observation, not a setting.
     */
    val locked: Flow<Boolean>

    /** False until the person has cleared the first-run welcome screen. */
    val onboarded: Flow<Boolean>

    /** Remember that the welcome screen has been answered, so it shows once. */
    suspend fun markOnboarded()
}
