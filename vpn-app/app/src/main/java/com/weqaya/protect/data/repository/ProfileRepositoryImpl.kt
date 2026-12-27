package com.weqaya.protect.data.repository

import android.content.res.Resources
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.BlockStepBody
import com.weqaya.protect.data.remote.LocksBody
import com.weqaya.protect.data.remote.SaveSettingsRequest
import com.weqaya.protect.data.remote.WaitDto
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.remote.apiCall
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.map
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.OffResult
import com.weqaya.protect.domain.model.OffStep
import com.weqaya.protect.domain.model.PendingOff
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.SavedSettings
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.blockItemOf
import com.weqaya.protect.domain.model.key
import com.weqaya.protect.domain.repository.ProfileRepository
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.Json

/**
 * Profiles, cached on disk.
 *
 * The cache is not an optimisation — it is what lets protection start while
 * offline. A phone that reboots out of coverage must still be able to bring the
 * tunnel up from the last known `dnsHostname`, so the network is only ever
 * consulted to *refresh* what we already have.
 */
@Singleton
class ProfileRepositoryImpl @Inject constructor(
    private val api: WeqayaApi,
    private val store: WeqayaStore,
    private val json: Json,
) : ProfileRepository {

    override val cachedProfiles: Flow<List<Profile>> = store.profiles

    override val selectedProfile: Flow<Profile?> = store.selectedProfile

    override suspend fun refresh(): Outcome<List<Profile>> =
        apiCall(json) { api.profiles() }
            .also { if (it is Outcome.Ok) it.value.user.let { u -> store.saveAccount(Account(u.id, u.name, u.phone)) } }
            .map { response ->
                response.profiles.map { Profile(it.profileId, it.dnsHostname, it.displayName) }
            }
            .also { outcome ->
                // Only a successful fetch replaces the cache. A failed refresh
                // must leave the last good profile intact, or a flaky network
                // would take away the user's ability to enable protection.
                if (outcome is Outcome.Ok) store.saveProfiles(outcome.value)
            }

    override suspend fun select(profile: Profile) {
        store.selectProfile(profile.profileId)
    }

    override suspend fun loadSettings(nextDnsId: String): Outcome<SavedSettings> =
        apiCall(json) { api.settings(nextDnsId) }.map { SavedSettings(it.settings, it.locks.items(), it.held, it.waits.pending()) }

    override suspend fun changeBlock(nextDnsId: String, item: BlockItem, step: OffStep): Outcome<OffResult> =
        apiCall(json) { api.changeBlock(nextDnsId, BlockStepBody(item.key, step.name.lowercase())) }
            .map { OffResult(it.off, it.tooEarly, it.waits?.pending()) }

    private fun List<WaitDto>.pending(): List<PendingOff> {
        val now = System.currentTimeMillis()
        return mapNotNull { w -> blockItemOf(w.block)?.let { PendingOff(it, now + w.leftMs) } }
    }

    override suspend fun lockBlocks(nextDnsId: String, items: Set<BlockItem>): Outcome<Set<BlockItem>> =
        apiCall(json) { api.lockBlocks(nextDnsId, LocksBody(items.map { it.key })) }.map { it.locks.items() }

    private fun List<String>.items(): Set<BlockItem> = mapNotNullTo(mutableSetOf(), ::blockItemOf)

    override suspend fun saveSettings(
        nextDnsId: String,
        settings: ProfileSettings,
    ): Outcome<ProfileSettings> =
        apiCall(json) { api.saveSettings(nextDnsId, SaveSettingsRequest(settings, keeps = true)) }.map { it.settings ?: settings }

    /** So the guides for other phones name their buttons in the language used here. */
    private fun phoneLanguage(): String =
        if (Resources.getSystem().configuration.locales[0].language == "ar") "ar" else "en"

    override suspend fun loadGuides(nextDnsId: String): Outcome<List<SetupGuide>> =
        apiCall(json) { api.guides(nextDnsId, phoneLanguage()) }.map { it.guides }
}
