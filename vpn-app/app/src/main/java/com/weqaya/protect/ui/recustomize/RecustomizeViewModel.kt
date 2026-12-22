package com.weqaya.protect.ui.recustomize

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.R
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.PendingOff
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.blocks
import com.weqaya.protect.domain.model.keepingBlocksOf
import com.weqaya.protect.domain.model.with
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.guard.BlockRelease
import com.weqaya.protect.guard.Guard
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class RecustomizeUiState(
    val loading: Boolean = true,
    val saving: Boolean = false,
    /** Null until loaded. Held whole so unshown sections round-trip untouched. */
    val settings: ProfileSettings? = null,
    /** What the server has: the difference from [settings] is what's unsaved. */
    val original: ProfileSettings? = null,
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
    /** Committed: switching a saved block off has to wait. */
    val blocksLocked: Boolean = true,
    /** This profile's requests to switch a block off. */
    val pending: List<PendingOff> = emptyList(),
    /** The block whose switch-off sheet is open. */
    val asking: BlockItem? = null,
    val askBusy: Boolean = false,
    /** Why the last step in the sheet didn't work (string resource id). */
    val askMessage: Int? = null,
) {
    /** Milliseconds left to wait (display only); null when no request is pending. */
    fun waitLeft(item: BlockItem): Long? =
        pending.firstOrNull { it.item == item }?.let { it.requestedAt + Guard.COOLDOWN_MS - System.currentTimeMillis() }

    /** A block that's live and can't just be switched off. Unsaved ones can. */
    fun holds(item: BlockItem): Boolean = blocksLocked && original?.blocks(item) == true

    val dirty: Boolean get() = settings != null && settings != original
}

/**
 * Backs the in-app protection editor for one profile.
 *
 * The whole [ProfileSettings] object is loaded and kept; the screen edits only
 * the fields it shows, and the untouched rest is sent back verbatim on save so
 * nothing the app doesn't surface (blocklists, custom domains) is dropped. The
 * locked toggles can be flipped in the UI model but the server re-forces them,
 * so a tampered client still can't disable them.
 *
 * While committed, switching off a block that's already saved doesn't edit
 * anything: it opens a request that waits (see [BlockRelease]).
 */
@HiltViewModel
class RecustomizeViewModel @Inject constructor(
    private val profiles: ProfileRepository,
    private val release: BlockRelease,
    store: WeqayaStore,
) : ViewModel() {

    private val _state = MutableStateFlow(RecustomizeUiState())
    val state: StateFlow<RecustomizeUiState> = _state.asStateFlow()

    private var profileId: String? = null

    init {
        viewModelScope.launch { store.locked.collect { v -> _state.update { it.copy(locked = v) } } }
        viewModelScope.launch { release.active.collect { v -> _state.update { it.copy(blocksLocked = v) } } }
        viewModelScope.launch {
            combine(release.pending, profiles.selectedProfile) { all, p -> all.filter { it.profileId == p?.profileId } }
                .collect { mine -> _state.update { it.copy(pending = mine) } }
        }
        // Follows the device's protection: this is a tab, so it outlives a switch
        // of protection made in Settings.
        viewModelScope.launch {
            profiles.selectedProfile.map { it?.profileId }.distinctUntilChanged().collect { id ->
                profileId = id
                _state.update { it.copy(asking = null, askBusy = false) }
                if (id != null) load(id) else _state.update { it.copy(loading = false, loadFailed = true) }
            }
        }
    }

    fun reload() {
        val id = profileId
        if (id != null) {
            load(id)
        } else {
            // No protection known yet: ask for it; the collector above takes over.
            viewModelScope.launch { profiles.refresh() }
        }
    }

    private fun load(id: String) {
        _state.update { it.copy(loading = true, loadFailed = false, saved = false, saveFailed = false) }
        viewModelScope.launch {
            val result = profiles.loadSettings(id)
            // Switched again while this was loading: a newer load owns the state.
            if (id != profileId) return@launch
            when (result) {
                is Outcome.Ok -> {
                    release.prune(id, result.value)
                    _state.update { it.copy(loading = false, settings = result.value, original = result.value) }
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, loadFailed = true) }
            }
        }
    }

    /** Leave without saving: back to what the server has. */
    fun discard() = _state.update { it.copy(settings = it.original, saveFailed = false) }

    fun toggleCategory(id: String, on: Boolean) = turn(BlockItem(BlockItem.Kind.Category, id), on)

    fun toggleService(id: String, on: Boolean) = turn(BlockItem(BlockItem.Kind.App, id), on)

    fun toggleSecurity(id: String, on: Boolean) = turn(BlockItem(BlockItem.Kind.Security, id), on)

    fun toggleBlocklist(id: String, on: Boolean) = edit { it.withBlocklist(id, on) }

    fun toggleNative(id: String, on: Boolean) = edit { it.withNative(id, on) }

    fun setControl(key: String, on: Boolean) = turn(BlockItem(BlockItem.Kind.Control, key), on)

    fun setDisguisedTrackers(on: Boolean) = edit { it.copy(disguisedTrackers = on) }

    fun setAllowAffiliate(on: Boolean) = edit { it.copy(allowAffiliate = on) }

    fun addDomain(allow: Boolean, raw: String) {
        if (allow && _state.value.locked) return
        val domain = cleanDomain(raw) ?: return
        edit { if (allow) it.addAllowlist(domain) else it.addDenylist(domain) }
    }

    fun removeDomain(allow: Boolean, domain: String) =
        if (allow) edit { it.removeAllowlist(domain) } else turn(BlockItem(BlockItem.Kind.Site, domain), false)

    private fun turn(item: BlockItem, on: Boolean) {
        if (!on && _state.value.holds(item)) {
            _state.update { it.copy(asking = item, askMessage = null) }
        } else {
            edit { it.with(item, on) }
        }
    }

    /* ── Switching a saved block off: request, wait, then confirm ── */

    fun closeAsk() = _state.update { it.copy(asking = null, askMessage = null) }

    fun requestOff() = answer { id, item -> if (release.request(id, item)) null else R.string.stop_need_internet }

    /** Keep the block: drops the request if there is one. */
    fun keepBlock() = answer { id, item -> release.cancel(id, item); null }

    fun finishOff() = answer { id, item ->
        when (release.check(id, item)) {
            Guard.ReleaseResult.Done -> switchOff(id, item)
            Guard.ReleaseResult.NoInternet -> R.string.stop_need_internet
            is Guard.ReleaseResult.TooEarly -> R.string.stop_too_early
            Guard.ReleaseResult.NotRequested -> null
        }
    }

    /** Saves only this change; other unsaved edits stay unsaved. */
    private suspend fun switchOff(id: String, item: BlockItem): Int? {
        val saved = _state.value.original?.with(item, false) ?: return null
        if (profiles.saveSettings(id, saved) !is Outcome.Ok) return R.string.recustomize_save_failed
        release.cancel(id, item)
        _state.update { it.copy(original = saved, settings = it.settings?.with(item, false)) }
        return null
    }

    /** Runs one step of the open sheet; it closes unless the step has a problem to report. */
    private fun answer(step: suspend (String, BlockItem) -> Int?) {
        val id = profileId ?: return
        val item = _state.value.asking ?: return
        if (_state.value.askBusy || _state.value.saving) return
        _state.update { it.copy(askBusy = true, askMessage = null) }
        viewModelScope.launch {
            val problem = step(id, item)
            _state.update {
                it.copy(
                    askBusy = false,
                    askMessage = problem,
                    asking = if (problem == null && it.asking == item) null else it.asking,
                )
            }
        }
    }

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
        val now = _state.value
        // Protection may have been turned on after a block was switched off here
        // but before saving: from then on, only stricter changes go through.
        val settings = now.settings?.let { s ->
            if (now.blocksLocked && now.original != null) s.keepingBlocksOf(now.original) else s
        } ?: return
        _state.update { it.copy(saving = true, saveFailed = false, saved = false) }
        viewModelScope.launch {
            when (profiles.saveSettings(id, settings)) {
                is Outcome.Ok -> _state.update { it.copy(saving = false, saved = true, settings = settings, original = settings) }
                is Outcome.Failure -> _state.update { it.copy(saving = false, saveFailed = true) }
            }
        }
    }
}
