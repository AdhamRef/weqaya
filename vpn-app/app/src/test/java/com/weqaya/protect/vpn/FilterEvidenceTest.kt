package com.weqaya.protect.vpn

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FilterEvidenceTest {
    private var clock = 0L
    private val evidence = FilterEvidence { clock }

    private fun query(name: String) = ByteArray(12) +
        name.split('.').flatMap { listOf(it.length.toByte()) + it.toByteArray().toList() }.toByteArray() +
        byteArrayOf(0, 0, 1, 0, 1)

    @Test fun readsTheName() {
        assertEquals("m.example.com", FilterEvidence.queryName(query("M.example.com")))
        assertEquals(null, FilterEvidence.queryName(ByteArray(5)))
        assertEquals(null, FilterEvidence.queryName(ByteArray(12) + byteArrayOf(40, 1)))
    }

    /** The false alert: an odd setting, but lookups are clearly being filtered. */
    @Test fun ordinaryTrafficMeansFiltering() {
        repeat(FilterEvidence.ENOUGH) { evidence.answered(query("site$it.com")) }
        clock = FilterEvidence.PATIENCE_MS * 10
        assertTrue(evidence.filtering)
        assertFalse(evidence.bypassed())
    }

    /** The true alert must survive: only Android's own checks get through. */
    @Test fun systemChecksProveNothing() {
        repeat(50) { evidence.answered(query("connectivitycheck.gstatic.com")); evidence.answered(query("x$it-dnsotls-ds.metric.gstatic.com")) }
        assertFalse("too early to say", evidence.bypassed())
        clock = FilterEvidence.PATIENCE_MS
        assertTrue(evidence.bypassed())
        evidence.reset()
        assertFalse(evidence.bypassed())
    }

    @Test fun sameProfileHoweverItIsWritten() {
        val own = "abc123.dns.nextdns.io"
        listOf(own, " ABC123.dns.nextdns.io. ", "Ahmed--Phone-abc123.dns.nextdns.io").forEach {
            assertTrue(it, PrivateDnsDetector.sameProfile(it, own))
        }
        listOf("dns.adguard.com", "xabc123.dns.nextdns.io", "zzz999.dns.nextdns.io").forEach {
            assertFalse(it, PrivateDnsDetector.sameProfile(it, own))
        }
    }
}
