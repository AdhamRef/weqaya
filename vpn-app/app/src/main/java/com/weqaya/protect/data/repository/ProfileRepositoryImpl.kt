package com.weqaya.protect.data.repository

import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.SaveSettingsRequest
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.remote.apiCall
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.map
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.repository.ProfileRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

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

    override suspend fun loadSettings(nextDnsId: String): Outcome<ProfileSettings> =
        apiCall(json) { api.settings(nextDnsId) }.map { it.settings }

    override suspend fun saveSettings(
        nextDnsId: String,
        settings: ProfileSettings,
    ): Outcome<Unit> =
        apiCall(json) { api.saveSettings(nextDnsId, SaveSettingsRequest(settings)) }.map { }

    override suspend fun loadGuides(nextDnsId: String): Outcome<List<SetupGuide>> =
        apiCall(json) { api.guides(nextDnsId) }.map { it.guides }
}
