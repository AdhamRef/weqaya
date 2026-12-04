package com.weqaya.protect.ui.recustomize

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class RecustomizeUiState(
    val loading: Boolean = true,
    val saving: Boolean = false,
    /** Null until loaded. Held whole so unshown sections round-trip untouched. */
    val settings: ProfileSettings? = null,
    val name: String? = null,
    /** True once a load or save failed; cleared on the next attempt. */
    val loadFailed: Boolean = false,
    val saveFailed: Boolean = false,
    val saved: Boolean = false,
    val showAdvanced: Boolean = false,
    val showAllApps: Boolean = false,
    val showPrivacy: Boolean = false,
    /** Committed: new always-allowed sites are refused. */
    val locked: Boolean = true,
)

/**
 * Backs the in-app protection editor for one profile.
 *
 * The whole [ProfileSettings] object is loaded and kept; the screen edits only
 * the fields it shows, and the untouched rest is sent back verbatim on save so
 * nothing the app doesn't surface (blocklists, custom domains) is dropped. The
 * locked toggles can be flipped in the UI model but the server re-forces them,
 * so a tampered client still can't disable them.
 */
@HiltViewModel
class RecustomizeViewModel @Inject constructor(
    private val profiles: ProfileRepository,
    store: WeqayaStore,
) : ViewModel() {

    private val _state = MutableStateFlow(RecustomizeUiState())
    val state: StateFlow<RecustomizeUiState> = _state.asStateFlow()

    private var profileId: String? = null

    init {
        viewModelScope.launch { store.locked.collect { v -> _state.update { it.copy(locked = v) } } }
    }

    /** Called once by the screen with the nav argument. */
    fun load(nextDnsId: String) {
        if (profileId == nextDnsId && _state.value.settings != null) return
        profileId = nextDnsId
        reload()
    }

    fun reload() {
        val id = profileId ?: return
        _state.update { it.copy(loading = true, loadFailed = false) }
        viewModelScope.launch {
            when (val result = profiles.loadSettings(id)) {
                is Outcome.Ok -> _state.update {
                    it.copy(loading = false, settings = result.value, loadFailed = false)
                }
                is Outcome.Failure -> _state.update {
                    it.copy(loading = false, loadFailed = true)
                }
            }
        }
    }

    fun toggleCategory(id: String, on: Boolean) = edit { it.withCategory(id, on) }

    fun toggleService(id: String, on: Boolean) = edit { it.withService(id, on) }

    fun toggleSecurity(id: String, on: Boolean) = edit { it.withSecurity(id, on) }

    fun toggleBlocklist(id: String, on: Boolean) = edit { it.withBlocklist(id, on) }

    fun toggleNative(id: String, on: Boolean) = edit { it.withNative(id, on) }

    fun setControl(key: String, on: Boolean) = edit { it.withControl(key, on) }

    fun setDisguisedTrackers(on: Boolean) = edit { it.copy(disguisedTrackers = on) }

    fun setAllowAffiliate(on: Boolean) = edit { it.copy(allowAffiliate = on) }

    fun addDomain(allow: Boolean, raw: String) {
        if (allow && _state.value.locked) return
        val domain = cleanDomain(raw) ?: return
        edit { if (allow) it.addAllowlist(domain) else it.addDenylist(domain) }
    }

    fun removeDomain(allow: Boolean, domain: String) =
        edit { if (allow) it.removeAllowlist(domain) else it.removeDenylist(domain) }

    fun toggleAdvanced() = _state.update { it.copy(showAdvanced = !it.showAdvanced) }

    fun toggleAllApps() = _state.update { it.copy(showAllApps = !it.showAllApps) }

    fun togglePrivacy() = _state.update { it.copy(showPrivacy = !it.showPrivacy) }

    private inline fun edit(transform: (ProfileSettings) -> ProfileSettings) {
        _state.update { s ->
            val current = s.settings ?: return@update s
            s.copy(settings = transform(current), saved = false, saveFailed = false)
        }
    }

    fun save() {
        val id = profileId ?: return
        val settings = _state.value.settings ?: return
        _state.update { it.copy(saving = true, saveFailed = false, saved = false) }
        viewModelScope.launch {
            when (profiles.saveSettings(id, settings)) {
                is Outcome.Ok -> _state.update { it.copy(saving = false, saved = true) }
                is Outcome.Failure -> _state.update { it.copy(saving = false, saveFailed = true) }
            }
        }
    }
}
