package com.weqaya.protect.domain

import com.weqaya.protect.domain.model.fridayDue
import com.weqaya.protect.domain.model.milestoneReached
import com.weqaya.protect.domain.model.weeklyCheckDue
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ProtectedDaysTest {
    @Test fun `a milestone is announced once, on the day it is reached`() {
        assertEquals(7, milestoneReached(6, 7))
        assertNull(milestoneReached(7, 7))
        assertNull(milestoneReached(7, 8))
        assertEquals(30, milestoneReached(5, 31)) // offline for a while: only the latest
        assertNull(milestoneReached(91, 90))
    }

    @Test fun `Friday is greeted once, on Friday, before sunset`() {
        val hour = 60L * 60 * 1000
        val now = 1_000 * 24 * hour
        assertTrue(fridayDue(null, now, friday = true, hour = 9))
        assertFalse(fridayDue(null, now, friday = false, hour = 12))
        assertFalse(fridayDue(null, now, friday = true, hour = 8))
        assertFalse(fridayDue(null, now, friday = true, hour = 16))
        assertFalse(fridayDue(now - 6 * hour, now, friday = true, hour = 15))
        assertTrue(fridayDue(now - 7 * 24 * hour, now, friday = true, hour = 9))
        assertTrue(fridayDue(now + hour, now, friday = true, hour = 9)) // a clock moved back
    }

    @Test fun `the weekly check waits a week, and for daytime`() {
        val week = 7L * 24 * 60 * 60 * 1000
        assertFalse(weeklyCheckDue(null, week, 12))
        assertFalse(weeklyCheckDue(week, 2 * week - 1, 12))
        assertTrue(weeklyCheckDue(week, 2 * week, 12))
        assertFalse(weeklyCheckDue(week, 2 * week, 23))
        assertTrue(weeklyCheckDue(2 * week, week, 12)) // a clock moved back must not silence it
    }
}
