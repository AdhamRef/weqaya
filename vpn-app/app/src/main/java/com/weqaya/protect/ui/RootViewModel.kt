package com.weqaya.protect.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.DeviceRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/** The three ways the app can open. */
enum class StartDest { ONBOARDING, LOGIN, HOME }

/**
 * Decides which screen the app opens on.
 *
 * The `null` (unknown) state is the point: reading the token and the onboarding
 * flag off disk is asynchronous, and defaulting to any concrete screen for those
 * few milliseconds would flash the wrong one — a login form at an already
 * signed-in user, or the welcome screen at a returning one.
 *
 *  - signed in            → straight to their shield.
 *  - not signed in, seen  → login (they know the app; don't re-ask if they're new).
 *  - not signed in, fresh → the welcome screen that sorts new from returning.
 */
@HiltViewModel
class RootViewModel @Inject constructor(
    auth: AuthRepository,
    devices: DeviceRepository,
) : ViewModel() {

    init {
        // Once per opening, and again for whoever signs in next.
        viewModelScope.launch { auth.isSignedIn.distinctUntilChanged().filter { it }.collect { devices.introduce() } }
    }

    val start: StateFlow<StartDest?> =
        combine(auth.isSignedIn, devices.onboarded) { signedIn, onboarded ->
            when {
                signedIn -> StartDest.HOME
                onboarded -> StartDest.LOGIN
                else -> StartDest.ONBOARDING
            }
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.Eagerly,
            initialValue = null,
        )
}
