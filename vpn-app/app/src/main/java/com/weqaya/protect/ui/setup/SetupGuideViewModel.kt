package com.weqaya.protect.ui.setup

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.getOrNull
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class SetupGuideUiState(
    val loading: Boolean = true,
    /** Set when loading failed; true when it's worth offering a retry. */
    val error: Boolean = false,
    val guides: List<SetupGuide> = emptyList(),
    /** Index into [guides] of the device being set up; null shows the device list. */
    val openGuide: Int? = null,
    val step: Int = 0,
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
) : ViewModel() {

    /** The protection these guides are for. */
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
            val result = profiles.loadGuides(id)
            profileId = id
            when (result) {
                is Outcome.Ok -> _state.update {
                    it.copy(loading = false, error = result.value.isEmpty(), guides = result.value)
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = true) }
            }
        }
    }

    private suspend fun currentProfile(): String? =
        (profiles.selectedProfile.first() ?: profiles.cachedProfiles.first().firstOrNull())?.profileId

    /** Back on this tab: another protection may have been picked meanwhile. */
    fun refresh() {
        // Still loading, or failed with its own retry on screen.
        if (_state.value.loading || _state.value.error) return
        viewModelScope.launch {
            if (currentProfile().let { it != null && it != profileId } && _state.value.openGuide == null) load()
        }
    }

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
