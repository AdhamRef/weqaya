package com.weqaya.protect.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.repository.AuthRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

/**
 * Decides which screen the app opens on.
 *
 * The tri-state (`null` = unknown) is the point: reading the token off disk is
 * asynchronous, and defaulting to `false` for those few milliseconds would show
 * a login screen to an already-signed-in user and then yank it away.
 */
@HiltViewModel
class RootViewModel @Inject constructor(
    auth: AuthRepository,
) : ViewModel() {

    val signedIn: StateFlow<Boolean?> = auth.isSignedIn
        .map { it }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.Eagerly,
            initialValue = null,
        )
}
