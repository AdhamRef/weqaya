package com.weqaya.protect

import com.weqaya.protect.ui.home.HomeUiState
import com.weqaya.protect.ui.home.StepId
import com.weqaya.protect.ui.home.steps
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WebBuildTest {
    @Test fun `the full lock is on, with the guard set up before the admin`() {
        assertTrue(BuildConfig.HARD_LOCK)
        val steps = HomeUiState().steps().map { it.first }
        assertEquals(listOf(StepId.Guard, StepId.Admin), steps.takeLast(2))
    }
}
