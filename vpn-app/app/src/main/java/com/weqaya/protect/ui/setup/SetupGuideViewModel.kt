package com.weqaya.protect.ui.setup

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.getOrNull
import com.weqaya.protect.domain.model.HomeDevice
import com.weqaya.protect.domain.model.HomeMark
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.repository.HomeDeviceRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class SetupGuideUiState(
    val loading: Boolean = true,
    /** Set when loading failed; true when it's worth offering a retry. */
    val error: Boolean = false,
    val guides: List<SetupGuide> = emptyList(),
    /** Index into [guides] of the device being set up; null shows the device list. */
    val openGuide: Int? = null,
    val step: Int = 0,
    /** What they said about each device at home; null when it couldn't be loaded. */
    val marks: Map<HomeDevice, HomeMark>? = null,
    /** A mark on its way to the server: its buttons wait. */
    val saving: Set<HomeDevice> = emptySet(),
    val markFailed: Boolean = false,
) {
    val current: SetupGuide? get() = openGuide?.let { guides.getOrNull(it) }
}

/**
 * The devices tab: the website's step-by-step setup for every device, so a
 * parent can protect the family laptop, an iPhone or the home router straight
 * from this phone. One step at a time, like the web wizard — a whole list of
 * instructions at once is where non-technical people get lost. A guide to come back
 * to at any time: it can't see the other device, so it never claims one is set up.
 */
@HiltViewModel
class SetupGuideViewModel @Inject constructor(
    private val profiles: ProfileRepository,
    private val home: HomeDeviceRepository,
) : ViewModel() {

    /** The protection on screen: ticks go to this one, even if another was picked since. */
    private var profileId: String? = null

    private val _state = MutableStateFlow(SetupGuideUiState())
    val state: StateFlow<SetupGuideUiState> = _state.asStateFlow()

    init {
        load()
    }

    fun load() {
        viewModelScope.launch {
            _state.update { it.copy(loading = true, error = false) }
            val id = currentProfile()
            if (id == null) {
                _state.update { it.copy(loading = false, error = true) }
                return@launch
            }
            val marks = async { home.load(id) }
            val result = profiles.loadGuides(id)
            // The guides are useful without the ticks, so failing to load those is only said in place.
            val known = marks.await().getOrNull()
            profileId = id
            when (result) {
                is Outcome.Ok -> _state.update {
                    it.copy(
                        loading = false, error = result.value.isEmpty(), guides = result.value,
                        marks = known, markFailed = false,
                    )
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = true) }
            }
        }
    }

    private suspend fun currentProfile(): String? =
        (profiles.selectedProfile.first() ?: profiles.cachedProfiles.first().firstOrNull())?.profileId

    /** Back on this tab: pick up ticks made on the website or another phone. */
    fun refresh() {
        // Still loading, or failed with its own retry on screen.
        if (_state.value.loading || _state.value.error) return
        viewModelScope.launch {
            val id = currentProfile() ?: return@launch
            if (id != profileId) {
                if (_state.value.openGuide == null) load()
                return@launch
            }
            val before = _state.value.marks
            val fresh = home.load(id).getOrNull() ?: return@launch
            // Ticked meanwhile: what's on screen is newer than the answer.
            _state.update { if (it.marks === before && it.saving.isEmpty()) it.copy(marks = fresh) else it }
        }
    }

    /** Shown at once, and put back if it couldn't be saved. A null [mark] takes one back. */
    fun mark(device: HomeDevice, mark: HomeMark?) {
        val id = profileId ?: return
        val before = _state.value.marks ?: return
        if (device in _state.value.saving) return
        _state.update { it.copy(marks = before.with(device, mark), saving = it.saving + device, markFailed = false) }
        viewModelScope.launch {
            val saved = home.mark(id, device, mark) is Outcome.Ok
            _state.update {
                it.copy(
                    marks = if (saved) it.marks else it.marks?.with(device, before[device]),
                    saving = it.saving - device,
                    markFailed = it.markFailed || !saved,
                )
            }
        }
    }

    private fun Map<HomeDevice, HomeMark>.with(device: HomeDevice, mark: HomeMark?) =
        if (mark == null) this - device else this + (device to mark)

    fun open(index: Int) = _state.update { it.copy(openGuide = index, step = 0) }

    /** Back from the wizard to the device list. */
    fun close() = _state.update { it.copy(openGuide = null, step = 0) }

    fun next() = _state.update { s ->
        val guide = s.current ?: return@update s
        if (s.step < guide.steps.lastIndex) {
            s.copy(step = s.step + 1)
        } else {
            s.copy(openGuide = null, step = 0)
        }
    }

    /** @return false when already on the first step (the caller then closes). */
    fun previous(): Boolean {
        val s = _state.value
        if (s.step == 0) return false
        _state.update { it.copy(step = it.step - 1) }
        return true
    }
}
