package com.weqaya.protect.ui.onboarding

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.domain.repository.DeviceRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Backs the one-time welcome screen. Its only job is to remember that the person
 * has answered "new or returning?", so they're never asked twice.
 */
@HiltViewModel
class OnboardingViewModel @Inject constructor(
    private val devices: DeviceRepository,
) : ViewModel() {

    fun markSeen() {
        viewModelScope.launch { devices.markOnboarded() }
    }
}
