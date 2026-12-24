package com.weqaya.protect.ui.recustomize

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.R
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.ui.questionnaire.ALWAYS_BLOCKED_APPS
import com.weqaya.protect.ui.questionnaire.CHOOSABLE_APPS
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.OffStep
import com.weqaya.protect.domain.model.PendingOff
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.SavedSettings
import com.weqaya.protect.domain.model.blocks
import com.weqaya.protect.domain.model.keepingBlocksOf
import com.weqaya.protect.domain.model.with
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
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
    /** Locked for good: only we can switch these off, when asked. */
    val locks: Set<BlockItem> = emptySet(),
    /** The "lock for good" sheet, while it's open. */
    val locking: Locking? = null,
) {
    /** Blocks that are live and could still be locked, in the order they're listed. */
    fun lockable(kind: BlockItem.Kind): List<BlockItem> {
        val saved = original ?: return emptyList()
        val ids = when (kind) {
            BlockItem.Kind.Category -> CATEGORIES.map { it.id }.filter { it in saved.categories && it !in LOCKED_CATEGORIES }
            BlockItem.Kind.App -> CHOOSABLE_APPS.map { it.id }.filter { it in saved.services }
            BlockItem.Kind.Site -> saved.denylist
            else -> emptyList()
        }
        return ids.map { BlockItem(kind, it) }.filter { it !in locks }
    }

    /** Milliseconds left to wait (display only); null when no request is pending. */
    fun waitLeft(item: BlockItem): Long? =
        pending.firstOrNull { it.item == item }?.let { it.readyAt - System.currentTimeMillis() }

    /** A block that's live and can't just be switched off. Unsaved ones can. */
    fun holds(item: BlockItem): Boolean = blocksLocked && original?.blocks(item) == true

    val dirty: Boolean get() = settings != null && settings != original
}

/** Choosing what to lock for good. */
data class Locking(
    val kind: BlockItem.Kind,
    val chosen: Set<BlockItem> = emptySet(),
    /** They ticked that they won't be able to open it themselves. */
    val understood: Boolean = false,
    val busy: Boolean = false,
    val failed: Boolean = false,
) {
    val ready: Boolean get() = chosen.isNotEmpty() && understood && !busy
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
 * anything: it opens a request that waits, on the server's clock.
 */
@HiltViewModel
class RecustomizeViewModel @Inject constructor(
    private val profiles: ProfileRepository,
    private val store: WeqayaStore,
) : ViewModel() {

    private val _state = MutableStateFlow(RecustomizeUiState())
    val state: StateFlow<RecustomizeUiState> = _state.asStateFlow()

    private var profileId: String? = null

    /** Either is enough for a saved block to wait: this phone's word, or the server's. */
    private var committedHere = true
    private var held = true

    init {
        viewModelScope.launch { store.locked.collect { v -> _state.update { it.copy(locked = v) } } }
        viewModelScope.launch {
            store.blocksLocked.collect { v ->
                committedHere = v
                _state.update { it.copy(blocksLocked = v || held) }
            }
        }
        // Follows the device's protection: this is a tab, so it outlives a switch
        // of protection made in Settings.
        viewModelScope.launch {
            profiles.selectedProfile.map { it?.profileId }.distinctUntilChanged().collect { id ->
                profileId = id
                _state.update { it.copy(asking = null, askBusy = false, pending = emptyList(), locking = null, saving = false) }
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
                    show(result.value)
                    handOver(id, result.value)
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, loadFailed = true) }
            }
        }
    }

    private fun show(saved: SavedSettings) {
        held = saved.held
        _state.update {
            it.copy(
                loading = false,
                settings = saved.settings,
                original = saved.settings,
                locks = saved.locks,
                pending = saved.waits,
                blocksLocked = committedHere || held,
            )
        }
    }

    /**
     * Requests an older version kept on this phone start their wait on the server:
     * it can't take a phone's word for when they began. Kept to try again without internet.
     */
    private suspend fun handOver(id: String, saved: SavedSettings) {
        val kept = store.oldPendingOff(id)
        if (kept.isEmpty()) return
        val old = kept.filter {
            saved.settings.blocks(it) && it !in saved.locks && !(it.kind == BlockItem.Kind.App && it.id in ALWAYS_BLOCKED_APPS)
        }
        for (item in old) {
            when (val result = profiles.changeBlock(id, item, OffStep.Request)) {
                is Outcome.Ok -> if (id == profileId) result.value.waits?.let { w -> _state.update { it.copy(pending = w) } }
                Outcome.Failure.Network -> return
                is Outcome.Failure -> Unit // refused: nothing to wait for, and it mustn't hold up the rest
            }
        }
        store.forgetOldPendingOff(id)
    }

    /** Back on this page: something may have changed since, like a lock we opened. */
    fun refresh() {
        val id = profileId ?: return
        fun quiet() = _state.value.let { !it.loading && !it.dirty && !it.saving && !it.askBusy && it.locking == null && it.settings != null }
        if (!quiet()) return
        val before = _state.value.original
        viewModelScope.launch {
            val fresh = (profiles.loadSettings(id) as? Outcome.Ok)?.value ?: return@launch
            // They changed something meanwhile: what's on screen is newer.
            if (id != profileId || !quiet() || _state.value.original != before) return@launch
            show(fresh)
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
        // A locked one opens the sheet that says so, instead of the wait.
        if (!on && (item in _state.value.locks || _state.value.holds(item))) {
            _state.update { it.copy(asking = item, askMessage = null) }
        } else {
            edit { it.with(item, on) }
        }
    }

    /* ── Locking a saved block for good ── */

    fun openLock(kind: BlockItem.Kind, chosen: BlockItem? = null) =
        _state.update { it.copy(asking = null, locking = Locking(kind, setOfNotNull(chosen))) }

    fun closeLock() = _state.update { if (it.locking?.busy == true) it else it.copy(locking = null) }

    fun chooseLock(item: BlockItem) = editLock { it.copy(chosen = if (item in it.chosen) it.chosen - item else it.chosen + item) }

    fun understandLock(yes: Boolean) = editLock { it.copy(understood = yes) }

    private fun editLock(change: (Locking) -> Locking) =
        _state.update { s -> s.copy(locking = s.locking?.let { if (it.busy) it else change(it) }) }

    fun lockForGood() {
        val id = profileId ?: return
        val lock = _state.value.locking?.takeIf { it.ready } ?: return
        _state.update { it.copy(locking = lock.copy(busy = true, failed = false)) }
        viewModelScope.launch {
            // The answer may be what got lost, not the lock: look before saying it failed.
            val locks = (profiles.lockBlocks(id, lock.chosen) as? Outcome.Ok)?.value
                ?: (profiles.loadSettings(id) as? Outcome.Ok)?.value?.locks?.takeIf { it.containsAll(lock.chosen) }
            if (id != profileId) return@launch
            if (locks == null) {
                _state.update { it.copy(locking = lock.copy(failed = true)) }
            } else {
                // The server dropped any request for them with the lock.
                _state.update { s -> s.copy(locks = locks, locking = null, pending = s.pending.filter { it.item !in locks }) }
            }
        }
    }

    /* ── Switching a saved block off: request, wait, then confirm ── */

    fun closeAsk() = _state.update { it.copy(asking = null, askMessage = null) }

    fun requestOff() = answer { id, item -> if (item in _state.value.locks) null else step(id, item, OffStep.Request) }

    /** Keep the block: drops the request if there is one. */
    fun keepBlock() = answer { id, item -> if (_state.value.waitLeft(item) == null) null else step(id, item, OffStep.Keep) }

    /** Switches off only this block; other unsaved edits stay unsaved. */
    fun finishOff() = answer { id, item -> step(id, item, OffStep.Finish) }

    /** @return why it didn't work, or null. */
    private suspend fun step(id: String, item: BlockItem, step: OffStep): Int? =
        when (val result = profiles.changeBlock(id, item, step)) {
            is Outcome.Ok -> {
                val now = result.value
                if (id == profileId) {
                    _state.update {
                        it.copy(
                            pending = now.waits ?: it.pending,
                            original = if (now.off) it.original?.with(item, false) else it.original,
                            settings = if (now.off) it.settings?.with(item, false) else it.settings,
                        )
                    }
                }
                if (now.tooEarly) R.string.stop_too_early else null
            }
            Outcome.Failure.Network -> R.string.stop_need_internet
            is Outcome.Failure -> R.string.recustomize_save_failed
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
            val result = profiles.saveSettings(id, settings)
            // Switched to another protection meanwhile: this answer isn't about what's on screen.
            if (id != profileId) return@launch
            when (result) {
                // What the server really has: it may have kept a block on.
                is Outcome.Ok -> _state.update {
                    it.copy(saving = false, saved = true, settings = result.value, original = result.value)
                }
                is Outcome.Failure -> _state.update { it.copy(saving = false, saveFailed = true) }
            }
        }
    }
}
