package com.weqaya.protect.domain.repository

import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountEdit
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.model.OffResult
import com.weqaya.protect.domain.model.OffStep
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.QuestionnaireResult
import com.weqaya.protect.domain.model.ReviewDraft
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.domain.model.SavedSettings
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.model.VolunteerOffer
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

    /** Change their own details. The session goes on, and protection isn't touched. */
    suspend fun update(edit: AccountEdit): Outcome<Account>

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

    /** Load a profile's current NextDNS settings for the in-app editor. */
    suspend fun loadSettings(nextDnsId: String): Outcome<SavedSettings>

    /** One step of switching a saved block off. The wait runs on the server, for every phone alike. */
    suspend fun changeBlock(nextDnsId: String, item: BlockItem, step: OffStep): Outcome<OffResult>

    /**
     * Lock blocks for good. Nothing here opens one again: only an admin can.
     * @return every locked block of the profile.
     */
    suspend fun lockBlocks(nextDnsId: String, items: Set<BlockItem>): Outcome<Set<BlockItem>>

    /**
     * Save edited settings back. The server re-forces locked protections and keeps
     * saved blocks that must wait. @return what is really saved.
     */
    suspend fun saveSettings(nextDnsId: String, settings: ProfileSettings): Outcome<ProfileSettings>

    /** Every device's setup tutorial for this profile (the "تركيب" screen). */
    suspend fun loadGuides(nextDnsId: String): Outcome<List<SetupGuide>>
}

/** Requests to stop protection or delete the account. Every call returns the current state. */
interface ReviewRepository {
    suspend fun load(): Outcome<Reviews>
    suspend fun send(draft: ReviewDraft): Outcome<Reviews>
    suspend fun cancel(kind: ReviewKind): Outcome<Reviews>

    /** Tell the server this phone applied the answer it was given. */
    suspend fun acknowledge(request: ReviewRequest): Outcome<Reviews>
}

/** The server's answer to a heartbeat. */
data class Beat(
    /** When it wants the next one, if it said. */
    val nextInMs: Long?,
    /** An answer to one of our requests is waiting. */
    val syncRequests: Boolean,
    /** When we answered a message they haven't opened yet. */
    val replyAt: Long? = null,
    /** A milestone of protected days reached with this very heartbeat. */
    val milestone: Int? = null,
)

/** «تواصل معنا»: the conversation with us, answered from the website's dashboard. */
interface MessageRepository {
    /** A reply is waiting to be read. */
    val unread: Flow<Boolean>

    /** Where to reach them, as far as we know: what they last wrote, or their account's number. */
    val phone: Flow<String?>

    /** The conversation, oldest first. Marks our replies as read. */
    suspend fun open(): Outcome<List<Message>>

    /** Retrying with the same [id] never sends twice. [phone] is where to reach them. */
    suspend fun send(id: String, topic: MessageTopic?, text: String, phone: String): Outcome<List<Message>>

    /** Offer to help. Sending again adds to the same offer. */
    suspend fun volunteer(offer: VolunteerOffer, phone: String): Outcome<Unit>

    /** Ask whether a reply is waiting: the heartbeat only does while protection is on. */
    suspend fun check()

    /** What the server said about a waiting reply. Announces each one once. */
    suspend fun heard(replyAt: Long?)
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

    /** Tell the account which phone this is, so support can help even before protection runs. */
    suspend fun introduce(): Outcome<Unit>

    /**
     * Something that happened on the way through setup, so the team can see where someone
     * got stuck. Kept on the phone until the server has it.
     */
    suspend fun note(kind: String, detail: String = "")

    suspend fun sendHeartbeat(nextDnsId: String?, vpnRunning: Boolean, openSteps: List<String>): Outcome<Beat>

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
