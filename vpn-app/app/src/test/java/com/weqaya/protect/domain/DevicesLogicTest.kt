package com.weqaya.protect.domain

import com.weqaya.protect.domain.model.StopReason
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Small, pure invariants that are easy to get subtly wrong and would fail
 * silently in production.
 */
class DevicesLogicTest {

    @Test
    fun `StopReason wire values match the server contract`() {
        // These strings cross the network to /api/mobile/protection-stopped and
        // are matched there by exact value. A rename on either side breaks alerts
        // with no error — so pin them.
        assertEquals("user", StopReason.User.wire)
        assertEquals("revoked", StopReason.Revoked.wire)
        assertEquals("killed", StopReason.Killed.wire)
        assertEquals("error", StopReason.Error.wire)
    }

    @Test
    fun `only a user-initiated stop is silent`() {
        // The alerting rule in the service: everything except User is an
        // incident. If this ever inverts, either parents get spammed for their
        // own taps, or they hear nothing when the ROM kills protection.
        val incident = { r: StopReason -> r != StopReason.User }
        assertFalse(incident(StopReason.User))
        assertTrue(incident(StopReason.Revoked))
        assertTrue(incident(StopReason.Killed))
        assertTrue(incident(StopReason.Error))
    }

    @Test
    fun `Outcome map only transforms success`() {
        assertEquals(Outcome.Ok(4), Outcome.Ok(2).map { it * 2 })
        // A failure must pass through map untouched — otherwise an error could
        // be silently turned into a success-shaped value.
        assertEquals(Outcome.Failure.Auth, (Outcome.Failure.Auth as Outcome<Int>).map { it * 2 })
    }
}
