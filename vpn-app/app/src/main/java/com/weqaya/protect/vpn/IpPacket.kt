package com.weqaya.protect.vpn

import java.net.Inet4Address
import java.net.InetAddress
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * Just enough IPv4/UDP to read a DNS query off the tun device and write a reply
 * back.
 *
 * The tunnel routes *only* the resolver address, so the only packets that ever
 * reach us are DNS queries to it. That is why this is a hand-rolled 150 lines
 * instead of a packet library: the grammar we must accept is tiny, and every
 * byte of it is described below.
 *
 * All multi-byte fields are network byte order (big-endian), which is
 * ByteBuffer's default — set explicitly anyway so a future edit can't silently
 * inherit a little-endian buffer.
 */
object IpPacket {

    const val PROTO_UDP = 17
    private const val IPV4_VERSION = 4
    private const val UDP_HEADER_LEN = 8
    private const val MIN_IPV4_HEADER = 20

    /** A parsed UDP datagram. `payload` is the DNS message itself. */
    data class Udp(
        val sourceIp: Inet4Address,
        val destIp: Inet4Address,
        val sourcePort: Int,
        val destPort: Int,
        val payload: ByteArray,
    ) {
        // ByteArray gets identity equals/hashCode, which would make two
        // structurally identical datagrams unequal and break any test that
        // compares them. Data classes generate the rest, so only these two need
        // fixing by hand.
        override fun equals(other: Any?): Boolean {
            if (this === other) return true
            if (other !is Udp) return false
            return sourceIp == other.sourceIp &&
                destIp == other.destIp &&
                sourcePort == other.sourcePort &&
                destPort == other.destPort &&
                payload.contentEquals(other.payload)
        }

        override fun hashCode(): Int {
            var result = sourceIp.hashCode()
            result = 31 * result + destIp.hashCode()
            result = 31 * result + sourcePort
            result = 31 * result + destPort
            result = 31 * result + payload.contentHashCode()
            return result
        }
    }

    /**
     * Parse one IPv4/UDP datagram.
     *
     * @return null for anything we don't handle — IPv6, non-UDP, a fragment, or
     * a truncated/lying header. Returning null (rather than throwing) is what
     * keeps the tun read loop from dying on a malformed packet: it drops the
     * packet and reads the next one, exactly as a router would.
     */
    fun parseUdp(data: ByteArray, length: Int): Udp? {
        if (length < MIN_IPV4_HEADER) return null

        val buffer = ByteBuffer.wrap(data, 0, length).order(ByteOrder.BIG_ENDIAN)

        val versionAndIhl = buffer.get(0).toInt() and 0xFF
        if ((versionAndIhl shr 4) != IPV4_VERSION) return null

        // IHL counts 32-bit words, so the header can be longer than 20 bytes
        // when options are present. Trusting a fixed 20 would read the options
        // as the UDP header.
        val headerLength = (versionAndIhl and 0x0F) * 4
        if (headerLength < MIN_IPV4_HEADER || headerLength > length) return null

        val totalLength = buffer.getShort(2).toInt() and 0xFFFF
        // The header's own length field is attacker-influenced; never trust it
        // past what was actually read.
        if (totalLength > length || totalLength < headerLength) return null

        // Reassembling fragments is a real state machine with real DoS
        // potential. A DNS query that needs fragmenting over a 1500-byte MTU
        // essentially doesn't exist, so dropping is correct and safe.
        val flagsAndOffset = buffer.getShort(6).toInt() and 0xFFFF
        val moreFragments = (flagsAndOffset and 0x2000) != 0
        val fragmentOffset = flagsAndOffset and 0x1FFF
        if (moreFragments || fragmentOffset != 0) return null

        if ((buffer.get(9).toInt() and 0xFF) != PROTO_UDP) return null

        val sourceIp = readIpv4(buffer, 12)
        val destIp = readIpv4(buffer, 16)

        if (totalLength < headerLength + UDP_HEADER_LEN) return null
        val sourcePort = buffer.getShort(headerLength).toInt() and 0xFFFF
        val destPort = buffer.getShort(headerLength + 2).toInt() and 0xFFFF
        val udpLength = buffer.getShort(headerLength + 4).toInt() and 0xFFFF
        if (udpLength < UDP_HEADER_LEN || headerLength + udpLength > totalLength) return null

        val payloadLength = udpLength - UDP_HEADER_LEN
        val payload = ByteArray(payloadLength)
        System.arraycopy(data, headerLength + UDP_HEADER_LEN, payload, 0, payloadLength)

        return Udp(sourceIp, destIp, sourcePort, destPort, payload)
    }

    /**
     * Build the reply to [query], carrying [payload] back to whoever asked.
     *
     * Source and destination are swapped from the query: the app asked
     * resolver:53 from itself:port, so the answer must come *from* resolver:53
     * back to that port, or the resolver drops it as unsolicited.
     */
    fun buildUdpResponse(query: Udp, payload: ByteArray): ByteArray {
        val udpLength = UDP_HEADER_LEN + payload.size
        val totalLength = MIN_IPV4_HEADER + udpLength
        val packet = ByteBuffer.allocate(totalLength).order(ByteOrder.BIG_ENDIAN)

        packet.put(0, ((IPV4_VERSION shl 4) or 5).toByte()) // version 4, IHL 5 (no options)
        packet.put(1, 0)
        packet.putShort(2, totalLength.toShort())
        // Identification only matters for reassembling fragments. We never
        // fragment, so 0 is correct rather than lazy.
        packet.putShort(4, 0)
        packet.putShort(6, 0x4000.toShort()) // Don't Fragment
        packet.put(8, 64) // TTL — this is a local hop; anything > 1 is fine.
        packet.put(9, PROTO_UDP.toByte())
        packet.putShort(10, 0) // checksum placeholder, filled below
        // Positioned first: `put(index, bytes)` in one call only exists from Android 15, and
        // would crash every older phone on its first answer.
        packet.position(12)
        packet.put(query.destIp.address)   // from the resolver...
        packet.put(query.sourceIp.address) // ...back to the asker

        val header = ByteArray(MIN_IPV4_HEADER)
        packet.position(0)
        packet.get(header, 0, MIN_IPV4_HEADER)
        packet.putShort(10, checksum(header, 0, MIN_IPV4_HEADER).toShort())

        packet.putShort(MIN_IPV4_HEADER, query.destPort.toShort())
        packet.putShort(MIN_IPV4_HEADER + 2, query.sourcePort.toShort())
        packet.putShort(MIN_IPV4_HEADER + 4, udpLength.toShort())
        packet.putShort(MIN_IPV4_HEADER + 6, 0) // UDP checksum placeholder
        packet.position(MIN_IPV4_HEADER + UDP_HEADER_LEN)
        packet.put(payload)

        val bytes = packet.array()
        // UDP checksums are optional over IPv4 (0 = "not computed"), but Android's
        // resolver is behind a real kernel path that may verify them, and a wrong
        // one is indistinguishable from a dropped answer. Cheap to get right.
        val udpChecksum = udpChecksum(bytes, query.destIp, query.sourceIp, udpLength)
        ByteBuffer.wrap(bytes).order(ByteOrder.BIG_ENDIAN)
            .putShort(MIN_IPV4_HEADER + 6, udpChecksum.toShort())

        return bytes
    }

    private fun readIpv4(buffer: ByteBuffer, offset: Int): Inet4Address {
        val raw = ByteArray(4)
        for (i in 0 until 4) raw[i] = buffer.get(offset + i)
        return InetAddress.getByAddress(raw) as Inet4Address
    }

    /**
     * The standard internet checksum (RFC 1071): one's-complement sum of 16-bit
     * words, folded, then complemented.
     */
    private fun checksum(data: ByteArray, offset: Int, length: Int, initial: Int = 0): Int {
        var sum = initial
        var i = offset
        val end = offset + length - 1
        while (i < end) {
            sum += ((data[i].toInt() and 0xFF) shl 8) or (data[i + 1].toInt() and 0xFF)
            i += 2
        }
        // A trailing odd byte is padded with a zero low byte, not dropped.
        if (i == end) sum += (data[i].toInt() and 0xFF) shl 8

        while (sum shr 16 != 0) sum = (sum and 0xFFFF) + (sum shr 16)
        return sum.inv() and 0xFFFF
    }

    /** UDP's checksum covers a pseudo-header of the IP addresses as well as itself. */
    private fun udpChecksum(
        packet: ByteArray,
        sourceIp: Inet4Address,
        destIp: Inet4Address,
        udpLength: Int,
    ): Int {
        var sum = 0
        for (address in listOf(sourceIp.address, destIp.address)) {
            sum += ((address[0].toInt() and 0xFF) shl 8) or (address[1].toInt() and 0xFF)
            sum += ((address[2].toInt() and 0xFF) shl 8) or (address[3].toInt() and 0xFF)
        }
        sum += PROTO_UDP
        sum += udpLength

        val computed = checksum(packet, MIN_IPV4_HEADER, udpLength, sum)
        // 0 is reserved to mean "no checksum", so a genuine result of 0 is
        // transmitted as 0xFFFF. They are equivalent in one's complement.
        return if (computed == 0) 0xFFFF else computed
    }
}
