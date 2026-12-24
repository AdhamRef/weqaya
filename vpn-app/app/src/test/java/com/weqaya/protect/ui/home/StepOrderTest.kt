package com.weqaya.protect.ui.home

import com.weqaya.protect.BuildConfig
import com.weqaya.protect.vpn.OemPowerManager
import com.weqaya.protect.vpn.setupReminderDue
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** What closes the ways out comes first, and stays asked for until it's done. */
class StepOrderTest {
    private val fresh = HomeUiState(vendor = OemPowerManager.Vendor.SAMSUNG, batteryUnrestricted = false, guardOffered = true)

    @Test fun `most important first`() {
        val lock = if (BuildConfig.HARD_LOCK) listOf(StepId.Admin, StepId.Guard) else emptyList()
        assertEquals(lock + listOf(StepId.AlwaysOn, StepId.Battery, StepId.Vendor), fresh.steps().map { it.first })
    }

    @Test fun `a phone that greys out the guard's switches is never asked for it`() {
        val grey = fresh.copy(guardOffered = false, adminActive = true, alwaysOn = true)
        assertFalse(grey.steps().any { it.first == StepId.Guard })
        assertFalse(grey.exposed)
    }

    @Test fun `exposed until every essential step is done, whatever the others say`() {
        assertTrue(fresh.copy(batteryUnrestricted = true, vendorDone = true).exposed)
        val essentials = fresh.copy(adminActive = true, guardEnabled = true, alwaysOn = true)
        assertFalse(essentials.exposed)
        if (BuildConfig.HARD_LOCK) assertTrue(essentials.copy(adminActive = false).exposed)
    }

    @Test fun `the reminder comes once a day, by day`() {
        val day = 86_400_000L
        assertFalse(setupReminderDue(null, day, 12)) // the first look only starts the clock
        assertFalse(setupReminderDue(day, 2 * day - 1, 12))
        assertTrue(setupReminderDue(day, 2 * day, 12))
        assertFalse(setupReminderDue(day, 2 * day, 3))
        assertTrue(setupReminderDue(5 * day, day, 12)) // the date was moved back
    }
}
