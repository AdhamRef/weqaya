package com.weqaya.protect.vpn

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.Inet4Address
import java.net.InetAddress
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * The packet layer is pure and self-contained, which is exactly why it's worth
 * testing hard: a checksum or offset bug here shows up as "DNS silently doesn't
 * resolve", with no stack trace to follow. These cases pin the wire format.
 */
class IpPacketTest {

    /** Hand-build an IPv4/UDP datagram to feed the parser. */
    private fun buildIpv4Udp(
        src: String,
        dst: String,
        srcPort: Int,
        dstPort: Int,
        payload: ByteArray,
    ): ByteArray {
        val udpLen = 8 + payload.size
        val total = 20 + udpLen
        val b = ByteBuffer.allocate(total).order(ByteOrder.BIG_ENDIAN)
        b.put(0, ((4 shl 4) or 5).toByte())
        b.putShort(2, total.toShort())
        b.putShort(6, 0x4000.toShort())
        b.put(8, 64)
        b.put(9, 17) // UDP
        b.put(12, (InetAddress.getByName(src) as Inet4Address).address)
        b.put(16, (InetAddress.getByName(dst) as Inet4Address).address)
        b.putShort(20, srcPort.toShort())
        b.putShort(22, dstPort.toShort())
        b.putShort(24, udpLen.toShort())
        b.position(28)
        b.put(payload)
        return b.array()
    }

    @Test
    fun `parses a well-formed UDP DNS query`() {
        val payload = byteArrayOf(0x12, 0x34, 0x01, 0x00)
        val packet = buildIpv4Udp("10.111.222.1", "10.111.222.2", 40000, 53, payload)

        val parsed = IpPacket.parseUdp(packet, packet.size)

        requireNotNull(parsed)
        assertEquals("10.111.222.1", parsed.sourceIp.hostAddress)
        assertEquals("10.111.222.2", parsed.destIp.hostAddress)
        assertEquals(40000, parsed.sourcePort)
        assertEquals(53, parsed.destPort)
        assertTrue(payload.contentEquals(parsed.payload))
    }

    @Test
    fun `rejects IPv6`() {
        val packet = ByteArray(40).also { it[0] = (6 shl 4).toByte() }
        assertNull(IpPacket.parseUdp(packet, packet.size))
    }

    @Test
    fun `rejects non-UDP protocols`() {
        val packet = buildIpv4Udp("1.1.1.1", "2.2.2.2", 1, 2, byteArrayOf(0))
        packet[9] = 6 // TCP
        assertNull(IpPacket.parseUdp(packet, packet.size))
    }

    @Test
    fun `rejects a fragment`() {
        val packet = buildIpv4Udp("1.1.1.1", "2.2.2.2", 1, 2, byteArrayOf(0))
        // Set the More Fragments bit.
        ByteBuffer.wrap(packet).order(ByteOrder.BIG_ENDIAN).putShort(6, 0x2000.toShort())
        assertNull(IpPacket.parseUdp(packet, packet.size))
    }

    @Test
    fun `rejects a header claiming more length than was read`() {
        val packet = buildIpv4Udp("1.1.1.1", "2.2.2.2", 1, 2, byteArrayOf(0, 0, 0, 0))
        // Total length says 200 bytes; only ~32 exist. A parser that trusts the
        // field reads out of bounds — this is the classic malformed-packet trap.
        ByteBuffer.wrap(packet).order(ByteOrder.BIG_ENDIAN).putShort(2, 200)
        assertNull(IpPacket.parseUdp(packet, packet.size))
    }

    @Test
    fun `honours IHL when options are present`() {
        // A 24-byte header (IHL=6) with 4 option bytes. The UDP header starts at
        // byte 24, not 20; a parser assuming a fixed 20 reads the options as
        // ports and gets everything wrong.
        val payload = byteArrayOf(0x55)
        val udpLen = 8 + payload.size
        val total = 24 + udpLen
        val b = ByteBuffer.allocate(total).order(ByteOrder.BIG_ENDIAN)
        b.put(0, ((4 shl 4) or 6).toByte())
        b.putShort(2, total.toShort())
        b.putShort(6, 0x4000.toShort())
        b.put(9, 17)
        b.put(12, (InetAddress.getByName("10.0.0.1") as Inet4Address).address)
        b.put(16, (InetAddress.getByName("10.0.0.2") as Inet4Address).address)
        b.putShort(24, 1234.toShort())
        b.putShort(26, 53.toShort())
        b.putShort(28, udpLen.toShort())
        b.position(32)
        b.put(payload)
        val packet = b.array()

        val parsed = IpPacket.parseUdp(packet, packet.size)
        requireNotNull(parsed)
        assertEquals(1234, parsed.sourcePort)
        assertEquals(53, parsed.destPort)
    }

    @Test
    fun `response swaps addresses and ports back to the asker`() {
        val query = IpPacket.Udp(
            sourceIp = InetAddress.getByName("10.111.222.1") as Inet4Address,
            destIp = InetAddress.getByName("10.111.222.2") as Inet4Address,
            sourcePort = 40000,
            destPort = 53,
            payload = byteArrayOf(0x12, 0x34),
        )
        val answer = byteArrayOf(0x12, 0x34, (0x81).toByte(), (0x80).toByte())

        val response = IpPacket.buildUdpResponse(query, answer)
        val parsed = IpPacket.parseUdp(response, response.size)

        requireNotNull(parsed)
        // From the resolver, back to the app that asked.
        assertEquals("10.111.222.2", parsed.sourceIp.hostAddress)
        assertEquals("10.111.222.1", parsed.destIp.hostAddress)
        assertEquals(53, parsed.sourcePort)
        assertEquals(40000, parsed.destPort)
        assertTrue(answer.contentEquals(parsed.payload))
    }

    @Test
    fun `response has a valid IPv4 header checksum`() {
        val query = IpPacket.Udp(
            sourceIp = InetAddress.getByName("192.168.1.5") as Inet4Address,
            destIp = InetAddress.getByName("10.111.222.2") as Inet4Address,
            sourcePort = 12345,
            destPort = 53,
            payload = byteArrayOf(0, 0),
        )
        val response = IpPacket.buildUdpResponse(query, byteArrayOf(0, 0, 0, 0))

        // The one's-complement sum over a correct header, including its own
        // checksum field, is 0xFFFF. Any receiver validates it this way.
        var sum = 0
        for (i in 0 until 20 step 2) {
            sum += ((response[i].toInt() and 0xFF) shl 8) or (response[i + 1].toInt() and 0xFF)
        }
        while (sum shr 16 != 0) sum = (sum and 0xFFFF) + (sum shr 16)
        assertEquals(0xFFFF, sum)
    }
}
