package com.weqaya.protect

import com.weqaya.protect.ui.home.HomeUiState
import com.weqaya.protect.ui.home.StepId
import com.weqaya.protect.ui.home.steps
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WebBuildTest {
    @Test fun `the full lock is on, and what closes the ways out comes first`() {
        assertTrue(BuildConfig.HARD_LOCK)
        val steps = HomeUiState(guardOffered = true).steps().map { it.first }
        assertEquals(listOf(StepId.Admin, StepId.Guard), steps.take(2))
    }
}
