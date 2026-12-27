package com.weqaya.protect.data.local

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.MutablePreferences
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.data.remote.JourneyEvent
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectedDays
import com.weqaya.protect.domain.model.milestoneReached
import com.weqaya.protect.domain.model.ReviewRequest
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.Serializable
// The reified encodeToString(value) lives here; without it the call resolves to
// the overload that wants an explicit SerializationStrategy.
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.security.SecureRandom
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore by preferencesDataStore(name = "weqaya")

@Serializable
private data class OldPendingOff(val profileId: String, val item: BlockItem, val requestedAt: Long)

@Serializable
private data class StoredProfile(val profileId: String, val dnsHostname: String, val displayName: String)

@Serializable
private data class StoredAccount(val id: String, val name: String, val phone: String)

/**
 * Everything the app keeps on disk.
 *
 * The session token is the only encrypted value — the rest (profile ids, the
 * chosen profile, timestamps) is either already public or meaningless to an
 * attacker, and encrypting it would buy nothing but Keystore round-trips on
 * every read.
 *
 * Note what is *not* here, and never will be: no history, no query log, no
 * resolved names. The app has no browsing data to store because it never has
 * any — DNS goes from the phone straight to NextDNS.
 */
@Singleton
class WeqayaStore @Inject constructor(
    @ApplicationContext private val context: Context,
    private val secure: SecureStore,
    private val json: Json,
) {
    private companion object {
        val TOKEN = stringPreferencesKey("session_token_enc")
        val ACCOUNT = stringPreferencesKey("account")
        val PROFILES = stringPreferencesKey("profiles")
        val SELECTED = stringPreferencesKey("selected_profile_id")
        val DEVICE_ID = stringPreferencesKey("device_id")
        val LAST_SYNC = longPreferencesKey("last_sync_at")
        val PROTECTION_SINCE = longPreferencesKey("protection_since")
        val LOCKED = booleanPreferencesKey("commitment_locked")
        val COMMITTED = booleanPreferencesKey("commitment_started")
        val PENDING_OFF = stringPreferencesKey("pending_block_off")
        val ONBOARDED = booleanPreferencesKey("onboarded")
        val HANDLED_ANSWERS = stringSetPreferencesKey("handled_answers")
        val DISMISSED_ANSWERS = stringSetPreferencesKey("dismissed_answers")
        val REVIEW_OPEN = booleanPreferencesKey("review_open")
        val VENDOR_DONE = booleanPreferencesKey("vendor_autostart_done")
        val ALWAYS_ON_DONE = booleanPreferencesKey("always_on_done")
        val SETUP_REMINDED = longPreferencesKey("setup_reminded_at")
        val GUARD_ARMED = booleanPreferencesKey("guard_armed")
        val GUARD_GREY = booleanPreferencesKey("guard_grey")
        val SYSTEM_ONLY = booleanPreferencesKey("system_only")
        val JOURNEY = stringPreferencesKey("journey")
        const val MAX_JOURNEY = 40
        val REPLY_HEARD = longPreferencesKey("reply_heard_at")
        val CONTACT_PHONE = stringPreferencesKey("contact_phone")
        val REPLY_UNREAD = booleanPreferencesKey("reply_unread")
        val DAYS = stringPreferencesKey("protected_days")
        val WEEKLY_AT = longPreferencesKey("weekly_check_at")
        val FRIDAY_AT = longPreferencesKey("friday_at")
    }

    private val prefs: Flow<Preferences> get() = context.dataStore.data

    /* ── Session ──────────────────────────────────── */

    val token: Flow<String?> = prefs.map { it[TOKEN]?.let(secure::decrypt) }

    /**
     * Read the token synchronously for the OkHttp interceptor, which is called
     * from OkHttp's own thread and can't suspend into a Flow collection.
     */
    suspend fun tokenNow(): String? = token.first()

    val account: Flow<Account?> = prefs.map { p ->
        p[ACCOUNT]?.let { raw ->
            runCatching { json.decodeFromString<StoredAccount>(raw) }
                .getOrNull()
                ?.let { Account(it.id, it.name, it.phone) }
        }
    }

    /**
     * Where they asked us to reach them: the number they last wrote to us from here, or
     * else their account's. A number of theirs we were told once isn't asked for again.
     */
    val contactPhone: Flow<String?> = combine(account, prefs) { a, p -> p[CONTACT_PHONE] ?: a?.phone }

    suspend fun setContactPhone(phone: String) {
        if (phone.isNotBlank()) context.dataStore.edit { p -> if (p[ACCOUNT] != null) p[CONTACT_PHONE] = phone }
    }

    suspend fun saveSession(token: String, account: Account) {
        val enc = secure.encrypt(token)
        context.dataStore.edit { p ->
            p[TOKEN] = enc
            putAccount(p, account)
        }
    }

    /** Their details as the server has them: they may have changed them on another phone. */
    suspend fun saveAccount(account: Account) {
        context.dataStore.edit { p -> if (p[TOKEN] != null) putAccount(p, account) }
    }

    private fun putAccount(p: MutablePreferences, account: Account) {
        val old = p[ACCOUNT]?.let { runCatching { json.decodeFromString<StoredAccount>(it) }.getOrNull() }
        // A new number of their own is newer than any they gave us for contact.
        if (old != null && old.phone != account.phone) p.remove(CONTACT_PHONE)
        p[ACCOUNT] = json.encodeToString(StoredAccount(account.id, account.name, account.phone))
    }

    /** A renewed token for the same session. */
    suspend fun saveToken(token: String) {
        val enc = secure.encrypt(token)
        // Signed out meanwhile: don't bring the session back.
        context.dataStore.edit { p -> if (p[TOKEN] != null) p[TOKEN] = enc }
    }

    /**
     * Wipe the session.
     *
     * Keeps `DEVICE_ID` deliberately: it identifies this *install*, not the
     * person, and preserving it across a sign-out/in means the dashboard shows
     * one device rather than accumulating a new ghost row on every login.
     */
    suspend fun clearSession() {
        context.dataStore.edit { p ->
            p.remove(TOKEN)
            p.remove(ACCOUNT)
            p.remove(CONTACT_PHONE)
            p.remove(PROFILES)
            p.remove(SELECTED)
            p.remove(LAST_SYNC)
            p.remove(PROTECTION_SINCE)
            p.remove(SYSTEM_ONLY)
            p.remove(JOURNEY)
            p.remove(REVIEW_OPEN)
            p.remove(REPLY_HEARD)
            p.remove(REPLY_UNREAD)
            p.remove(DAYS)
            p.remove(WEEKLY_AT)
        }
        // The old ciphertext is already gone; rotating the key means any copy of
        // it that escaped in a backup can never be decrypted either.
        secure.destroyKey()
    }

    /* ── Profiles ─────────────────────────────────── */

    val profiles: Flow<List<Profile>> = prefs.map { p ->
        p[PROFILES]?.let { raw ->
            runCatching { json.decodeFromString<List<StoredProfile>>(raw) }.getOrNull()
        }.orEmpty().map { Profile(it.profileId, it.dnsHostname, it.displayName) }
    }

    val selectedProfile: Flow<Profile?> = prefs.map { p ->
        val id = p[SELECTED] ?: return@map null
        val stored = p[PROFILES]?.let { raw ->
            runCatching { json.decodeFromString<List<StoredProfile>>(raw) }.getOrNull()
        }.orEmpty()
        stored.firstOrNull { it.profileId == id }
            ?.let { Profile(it.profileId, it.dnsHostname, it.displayName) }
    }

    suspend fun saveProfiles(list: List<Profile>) {
        context.dataStore.edit { p ->
            p[PROFILES] = json.encodeToString(
                list.map { StoredProfile(it.profileId, it.dnsHostname, it.displayName) },
            )
            val selected = p[SELECTED]
            // Always land on a usable profile so the flow stays login → one tap.
            // Default to the most recent (the server returns newest-first); a
            // user with several profiles sees which one is active in the
            // dashboard and can switch in a tap. This must NOT be gated on
            // "exactly one profile" — doing so left multi-profile users on a
            // "no profile" empty state even though their profiles had loaded.
            // Also clears the selection if the chosen profile vanished (deleted
            // on the web), rather than stranding the user on one that's gone.
            if (selected == null && list.isNotEmpty()) {
                p[SELECTED] = list.first().profileId
            } else if (selected != null && list.none { it.profileId == selected }) {
                p.remove(SELECTED)
            }
        }
    }

    suspend fun selectProfile(profileId: String) {
        context.dataStore.edit { it[SELECTED] = profileId }
    }

    /* ── Device + telemetry ───────────────────────── */

    /**
     * A random id minted once per install.
     *
     * Not SSAID/IMEI/advertising id on purpose. Those are stable across
     * reinstalls and shared across apps, which makes them tracking identifiers —
     * exactly the thing a privacy-first app must not collect. This one is
     * meaningless outside our own device table and dies with an uninstall.
     */
    suspend fun deviceId(): String {
        prefs.first()[DEVICE_ID]?.let { return it }
        val bytes = ByteArray(24).also { SecureRandom().nextBytes(it) }
        val generated = android.util.Base64.encodeToString(
            bytes,
            android.util.Base64.NO_WRAP or android.util.Base64.URL_SAFE or android.util.Base64.NO_PADDING,
        )
        // edit{} is atomic, so two racing callers agree on one id.
        var winner = generated
        context.dataStore.edit { p ->
            val existing = p[DEVICE_ID]
            if (existing != null) winner = existing else p[DEVICE_ID] = generated
        }
        return winner
    }

    val lastSyncAt: Flow<Long?> = prefs.map { it[LAST_SYNC] }

    suspend fun markSynced(at: Long) {
        context.dataStore.edit { it[LAST_SYNC] = at }
    }

    /** Survives process death so "متصل منذ" doesn't reset when the ROM restarts us. */
    val protectionSince: Flow<Long?> = prefs.map { it[PROTECTION_SINCE] }

    suspend fun setProtectionSince(at: Long?) {
        context.dataStore.edit { p ->
            if (at == null) {
                p.remove(PROTECTION_SINCE)
            } else {
                p[PROTECTION_SINCE] = at
                p[COMMITTED] = true
            }
        }
    }

    /* ── Commitment lock ──────────────────────────── */

    /**
     * The commitment: while true, the app offers no way to turn protection off.
     *
     * ON BY DEFAULT — note the `!= false`, not `== true`. Protection that a
     * weaker moment can switch off is protection that doesn't hold, and asking
     * people to opt in meant the ones who most needed it were the least likely
     * to. Leaving is still possible, just not casual: uninstalling the app,
     * which is visible to whoever is keeping them accountable.
     *
     * The only way back to false is [com.weqaya.protect.guard.Guard.release], once
     * a request to stop was approved. The key is kept out of
     * [clearSession] so signing out can't be used as a backdoor to lift it.
     */
    val locked: Flow<Boolean> = prefs.map { it[LOCKED] != false }

    /** Only [com.weqaya.protect.guard.Guard] calls this. */
    suspend fun setLocked(value: Boolean) {
        context.dataStore.edit {
            it[LOCKED] = value
            if (!value) it.remove(GUARD_ARMED)
            // Requests belong to one commitment; a new one starts its waits afresh.
            it.remove(PENDING_OFF)
        }
    }

    /**
     * Whether switching a block off has to wait. [locked] is on from install, but
     * someone still choosing what to block, before protection has ever run, has
     * committed to nothing yet.
     */
    val blocksLocked: Flow<Boolean> = prefs.map {
        it[LOCKED] != false && (it[COMMITTED] == true || it[PROTECTION_SINCE] != null)
    }

    /**
     * Requests to switch a block off that versions before 1.8 kept on the phone. The
     * server keeps them now, so they are handed over and forgotten.
     */
    suspend fun oldPendingOff(profileId: String): List<BlockItem> =
        readOldPendingOff(prefs.first()).filter { it.profileId == profileId }.map { it.item }

    internal suspend fun putOldPendingOff(raw: String) { context.dataStore.edit { it[PENDING_OFF] = raw } }

    suspend fun forgetOldPendingOff(profileId: String) {
        context.dataStore.edit { p ->
            if (p[PENDING_OFF] == null) return@edit
            val rest = readOldPendingOff(p).filter { it.profileId != profileId }
            if (rest.isEmpty()) p.remove(PENDING_OFF) else p[PENDING_OFF] = json.encodeToString(rest)
        }
    }

    private fun readOldPendingOff(p: Preferences): List<OldPendingOff> =
        p[PENDING_OFF]?.let { raw -> runCatching { json.decodeFromString<List<OldPendingOff>>(raw) }.getOrNull() }.orEmpty()

    /* ── Requests to stop or delete ───────────────── */

    /** Answers already applied and announced ([ReviewRequest.answerKey]). */
    suspend fun handledAnswers(): Set<String> = prefs.first()[HANDLED_ANSWERS].orEmpty()

    suspend fun markHandled(key: String) {
        context.dataStore.edit { it[HANDLED_ANSWERS] = it[HANDLED_ANSWERS].orEmpty() + key }
    }

    /** Answers the person has read and put away. */
    val dismissedAnswers: Flow<Set<String>> = prefs.map { it[DISMISSED_ANSWERS].orEmpty() }

    suspend fun dismissAnswer(key: String) {
        context.dataStore.edit { it[DISMISSED_ANSWERS] = it[DISMISSED_ANSWERS].orEmpty() + key }
    }

    /** A request is open, so the watchdog should ask for its answer too. */
    val reviewOpen: Flow<Boolean> = prefs.map { it[REVIEW_OPEN] == true }

    suspend fun setReviewOpen(open: Boolean) {
        context.dataStore.edit { it[REVIEW_OPEN] = open }
    }

    /* ── Messages ─────────────────────────────────── */

    val replyUnread: Flow<Boolean> = prefs.map { it[REPLY_UNREAD] == true }

    suspend fun setReplyRead() { context.dataStore.edit { it[REPLY_UNREAD] = false } }

    /** @return true the first time this reply is heard of. */
    suspend fun hearReply(at: Long): Boolean {
        var fresh = false
        context.dataStore.edit {
            fresh = at > (it[REPLY_HEARD] ?: 0L)
            if (fresh) {
                it[REPLY_HEARD] = at
                it[REPLY_UNREAD] = true
            }
        }
        return fresh
    }

    /* ── Setup steps we can't read back from the system ── */

    val vendorDone: Flow<Boolean> = prefs.map { it[VENDOR_DONE] == true }
    suspend fun setVendorDone() { context.dataStore.edit { it[VENDOR_DONE] = true } }

    val alwaysOnDone: Flow<Boolean> = prefs.map { it[ALWAYS_ON_DONE] == true }
    suspend fun setAlwaysOnDone() { context.dataStore.edit { it[ALWAYS_ON_DONE] = true } }

    /** Synchronous read for the self-heal paths (boot/watchdog) that can't collect. */
    suspend fun lockedNow(): Boolean = locked.first()

    /**
     * Whether the boot and watchdog paths should bring protection back.
     *
     * The website build's lock outranks everything, even a cleared start time. On
     * Play, someone who disconnected the VPN in Settings is told, not overruled.
     */
    suspend fun shouldBeOn(): Boolean =
        (BuildConfig.HARD_LOCK && lockedNow()) || protectionSince.first() != null

    /** Both of the guard's switches have been on during this commitment. */
    val guardArmed: Flow<Boolean> = prefs.map { it[GUARD_ARMED] == true }
    suspend fun setGuardArmed(value: Boolean) { context.dataStore.edit { it[GUARD_ARMED] = value } }

    /** They found the guard's switch grey, so it's no longer asked for. */
    val guardGrey: Flow<Boolean> = prefs.map { it[GUARD_GREY] == true }
    suspend fun setGuardGrey() { context.dataStore.edit { it[GUARD_GREY] = true } }

    /** Android refuses this phone the VPN, so its own Private DNS protects it (vpn/SystemProtection). */
    val systemOnly: Flow<Boolean> = prefs.map { it[SYSTEM_ONLY] == true }
    suspend fun setSystemOnly() { context.dataStore.edit { it[SYSTEM_ONLY] = true } }

    /* ── The way through setup, until the server has it ── */

    private fun journeyIn(p: Preferences): List<JourneyEvent> =
        p[JOURNEY]?.let { runCatching { json.decodeFromString<List<JourneyEvent>>(it) }.getOrNull() }.orEmpty()

    suspend fun journey(): List<JourneyEvent> = journeyIn(prefs.first())

    /** The newest [MAX_JOURNEY] are enough to help, however long the phone is offline. */
    suspend fun addJourney(event: JourneyEvent) {
        context.dataStore.edit { it[JOURNEY] = json.encodeToString((journeyIn(it) + event).takeLast(MAX_JOURNEY)) }
    }

    suspend fun forgetJourney(sent: List<JourneyEvent>) {
        if (sent.isNotEmpty()) context.dataStore.edit { it[JOURNEY] = json.encodeToString(journeyIn(it) - sent.toSet()) }
    }

    /** When we last said an essential setup step is open. */
    suspend fun setupRemindedAt(): Long? = prefs.first()[SETUP_REMINDED]
    suspend fun setSetupRemindedAt(at: Long) { context.dataStore.edit { it[SETUP_REMINDED] = at } }

    /* ── Protected days ───────────────────────────── */

    /** The selected protection's count, as the server last told it. */
    val protectedDays: Flow<ProtectedDays?> = prefs.map { p ->
        p[DAYS]?.let { raw -> runCatching { json.decodeFromString<ProtectedDays>(raw) }.getOrNull() }
            ?.takeIf { it.profileId == p[SELECTED] }
    }

    /** @return a milestone this count has just reached. */
    suspend fun saveDays(profileId: String, total: Int, week: Int): Int? {
        var reached: Int? = null
        context.dataStore.edit { p ->
            val before = p[DAYS]?.let { raw -> runCatching { json.decodeFromString<ProtectedDays>(raw) }.getOrNull() }
            // A first count, or another protection's, isn't something that happened today.
            reached = before?.takeIf { it.profileId == profileId }?.let { milestoneReached(it.total, total) }
            p[DAYS] = json.encodeToString(ProtectedDays(profileId, total, week))
        }
        return reached
    }

    suspend fun weeklyCheckAt(): Long? = prefs.first()[WEEKLY_AT]
    suspend fun setWeeklyCheckAt(at: Long) { context.dataStore.edit { it[WEEKLY_AT] = at } }

    suspend fun fridayAt(): Long? = prefs.first()[FRIDAY_AT]
    suspend fun setFridayAt(at: Long) { context.dataStore.edit { it[FRIDAY_AT] = at } }

    /* ── First-run onboarding ─────────────────────── */

    /**
     * Whether the person has been past the welcome/"new or returning?" screen.
     * Kept out of [clearSession] on purpose: signing out is not a reason to make
     * a returning user re-answer whether they're new — they aren't.
     */
    val onboarded: Flow<Boolean> = prefs.map { it[ONBOARDED] == true }

    suspend fun setOnboarded() {
        context.dataStore.edit { it[ONBOARDED] = true }
    }
}
