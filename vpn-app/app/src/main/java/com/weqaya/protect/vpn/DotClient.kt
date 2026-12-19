package com.weqaya.protect.vpn

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withTimeoutOrNull
import java.io.DataInputStream
import java.io.DataOutputStream
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger
import javax.net.ssl.SNIHostName
import javax.net.ssl.SSLSocket
import javax.net.ssl.SSLSocketFactory

/**
 * A DNS-over-TLS client for one NextDNS profile (RFC 7858).
 *
 * This class *is* the product's privacy promise in code. Two properties matter
 * more than anything else here:
 *
 *  1. It connects directly to `<profile>.dns.nextdns.io`. There is no Weqaya
 *     server in this path — we could not see a user's queries if we wanted to.
 *  2. It is encrypted and authenticated end-to-end, so the user's ISP can't read
 *     the queries either, which is most of the point of DoT over plain DNS.
 *
 * One TLS connection is reused for every query. A handshake per query would add
 * ~100ms of RTTs to every name a phone resolves, which on a mobile network is
 * the difference between "protection is invisible" and "the internet got slow"
 * — and a user who thinks protection broke their phone turns it off.
 */
class DotClient(
    private val hostname: String,
    /**
     * VpnService.protect. Marks our socket so it bypasses the tunnel.
     *
     * Not strictly load-bearing today (we only route the resolver's address, so
     * this socket wouldn't be captured anyway) but it is the one line standing
     * between this design and an infinite loop if anyone ever widens the routes.
     * Cheap insurance against a catastrophic, hard-to-diagnose bug.
     */
    private val protectSocket: (Socket) -> Boolean,
    private val scope: CoroutineScope,
) {
    private companion object {
        const val PORT = 853
        const val QUERY_TIMEOUT_MS = 4_000L
        const val CONNECT_TIMEOUT_MS = 5_000
        const val DOT_FAILURES_BEFORE_DOH = 3
        /** How long to stay on DoH before giving DoT another chance. */
        const val DOH_PERIOD_MS = 15 * 60_000L
        /** DNS-over-TCP/TLS messages are at most 65535 bytes by the 2-byte prefix. */
        const val MAX_MESSAGE = 65_535
    }

    private class Connection(
        val socket: SSLSocket,
        val input: DataInputStream,
        val output: DataOutputStream,
    ) {
        lateinit var reader: Job

        /**
         * Cleared by the reader the instant it stops.
         *
         * Without this, a connection whose reader had died stayed installed as
         * the live one. Writes into a half-open socket — the normal state after a
         * Wi-Fi-to-mobile switch, where no RST ever arrives — succeed and flush
         * happily, so every query afterwards was sent into a void and timed out.
         * To the user that is minutes of "no internet" from an app that claims to
         * be protecting them. A dead reader now means the next query reconnects.
         */
        @Volatile
        var alive: Boolean = true
    }

    private val lock = Mutex()
    private var connection: Connection? = null

    /** Queries awaiting an answer, keyed by the id we assigned upstream. */
    private val pending = ConcurrentHashMap<Int, CompletableDeferred<ByteArray>>()
    private val nextId = AtomicInteger(0)

    /**
     * Resolve one DNS message.
     *
     * @param query a complete wire-format DNS query, straight off the tun.
     * @return the wire-format response, or null on timeout/failure — the caller
     * drops it and the client's own resolver retries, which is exactly what
     * would happen to a lost UDP packet on a real network.
     */
    suspend fun query(query: ByteArray): ByteArray? {
        if (query.size < 2 || query.size > MAX_MESSAGE) return null

        // Port 853 blocked or broken on this network: go straight to DoH.
        if (System.currentTimeMillis() < dohUntil) return doh.query(query)

        val answer = queryDot(query)
        if (answer != null) {
            dotFailures.set(0)
            return answer
        }
        // DoT failed for this query. Answer it over DoH so the page still
        // loads, and after a few failures in a row stop trying DoT for a while
        // rather than making every lookup wait out a timeout first.
        if (dotFailures.incrementAndGet() >= DOT_FAILURES_BEFORE_DOH) {
            if (dohUntil < System.currentTimeMillis()) VpnLog.w("DoT keeps failing on this network — using DoH")
            dohUntil = System.currentTimeMillis() + DOH_PERIOD_MS
            dotFailures.set(0)
        }
        return doh.query(query)
    }

    /**
     * Some networks block or tamper with port 853 (DoT) — certain ISPs, hotel
     * and campus Wi-Fi, carriers that force their own DNS. There, every lookup
     * failed and "normal sites don't open" while the same app worked fine on
     * another network. DNS-over-HTTPS to the same profile on port 443 looks like
     * any other HTTPS traffic and gets through.
     */
    private val doh = DohClient(hostname)
    private val dotFailures = AtomicInteger(0)
    @Volatile private var dohUntil = 0L

    private suspend fun queryDot(query: ByteArray): ByteArray? {

        // The transaction id is chosen by whichever app asked, so two apps can
        // easily pick the same one at the same moment. Multiplexing them onto
        // one TLS connection under their own ids would cross the answers over —
        // a wrong-answer bug that looks exactly like DNS poisoning. So we swap
        // in an id that is unique to this connection and restore theirs on the
        // way back.
        val originalId = ((query[0].toInt() and 0xFF) shl 8) or (query[1].toInt() and 0xFF)
        val upstreamId = nextId.incrementAndGet() and 0xFFFF

        val rewritten = query.copyOf()
        rewritten[0] = (upstreamId shr 8).toByte()
        rewritten[1] = (upstreamId and 0xFF).toByte()

        val deferred = CompletableDeferred<ByteArray>()
        pending[upstreamId] = deferred

        return try {
            if (!send(rewritten)) return null

            val response = withTimeoutOrNull(QUERY_TIMEOUT_MS) { deferred.await() } ?: return null

            // Hand back the id the caller expects, or its resolver ignores this.
            if (response.size >= 2) {
                response[0] = (originalId shr 8).toByte()
                response[1] = (originalId and 0xFF).toByte()
            }
            response
        } finally {
            // Always: a timed-out entry left here is a slow memory leak that
            // only shows up after hours of uptime.
            pending.remove(upstreamId)
        }
    }

    private suspend fun send(message: ByteArray): Boolean = lock.withLock {
        repeat(2) { attempt ->
            // Drop a connection whose reader has gone before trying to use it.
            if (connection?.alive == false) teardown()

            val conn = try {
                connection ?: connect().also { connection = it }
            } catch (e: Exception) {
                VpnLog.w("DoT connect failed (attempt ${attempt + 1})", e)
                return@repeat
            }
            try {
                // RFC 7858 §3.3: each message is prefixed with its 2-byte length,
                // because TLS is a stream with no message boundaries of its own.
                conn.output.writeShort(message.size)
                conn.output.write(message)
                conn.output.flush()
                return@withLock true
            } catch (e: Exception) {
                // A connection idle for minutes is routinely closed by the peer
                // or a carrier NAT, and we only find out by writing to it. One
                // silent reconnect turns that into a non-event.
                teardown()
                if (attempt == 1) return@withLock false
            }
        }
        false
    }

    private fun connect(): Connection {
        val socket = Socket()
        // Protect *before* connecting: once the socket has picked a route the
        // mark is too late to apply.
        protectSocket(socket)
        socket.connect(InetSocketAddress(hostname, PORT), CONNECT_TIMEOUT_MS)

        val ssl = (SSLSocketFactory.getDefault() as SSLSocketFactory)
            .createSocket(socket, hostname, PORT, true) as SSLSocket

        ssl.sslParameters = ssl.sslParameters.apply {
            // ── The two most important lines in this file ──
            //
            // A raw SSLSocket does NOT verify that the certificate actually
            // belongs to the host it dialled. Without this, any certificate
            // signed by any trusted CA is accepted, and the "encrypted" DoT
            // channel can be transparently intercepted — silently, with no
            // error, by exactly the network operator DoT exists to defend
            // against. This is the classic Java TLS footgun; HttpsURLConnection
            // and OkHttp set it for you, and here nobody does.
            endpointIdentificationAlgorithm = "HTTPS"

            // SNI is doing double duty: TLS needs it to be handed the right
            // certificate, and NextDNS uses the hostname itself to identify
            // *which profile* is asking. Omit it and the query resolves against
            // no profile at all — unfiltered, and silently so.
            serverNames = listOf(SNIHostName(hostname))
        }
        ssl.startHandshake()

        val input = DataInputStream(ssl.inputStream.buffered())
        val output = DataOutputStream(ssl.outputStream.buffered())
        val conn = Connection(ssl, input, output)

        // One reader per connection, fanning responses back out to their
        // waiters. Responses can arrive in any order — that's the whole point of
        // multiplexing — so a read-after-write per query would deadlock the
        // moment two overlap.
        conn.reader = scope.launch(Dispatchers.IO) {
            runCatching {
                while (true) {
                    val length = input.readUnsignedShort()
                    if (length == 0 || length > MAX_MESSAGE) break
                    val body = ByteArray(length)
                    input.readFully(body)
                    if (body.size < 2) continue
                    val id = ((body[0].toInt() and 0xFF) shl 8) or (body[1].toInt() and 0xFF)
                    pending.remove(id)?.complete(body)
                }
            }
            // Whether we broke out or threw, this connection is finished. Flagged
            // rather than torn down here: `teardown` runs under `lock`, which the
            // caller still holds while `connect` is on the stack, so taking it
            // from this coroutine would deadlock on the very first connection.
            // Waiters are left to their own timeout, which keeps this off the hot
            // path.
            conn.alive = false
        }

        return conn
    }

    private fun teardown() {
        connection?.let { conn ->
            conn.alive = false
            conn.reader.cancel()
            runCatching { conn.socket.close() }
        }
        connection = null
    }

    /**
     * Drop the connection because the network underneath it changed.
     *
     * A TLS session is bound to the interface it was opened on. After a
     * Wi-Fi-to-mobile handover the old socket is unusable but often not visibly
     * closed, so the failure is silent. Called from the service's network
     * callback, this makes the next query pay one reconnect instead of a string
     * of five-second timeouts.
     */
    suspend fun reconnectOnNetworkChange() {
        // A new network may well allow DoT again.
        dohUntil = 0L
        dotFailures.set(0)
        lock.withLock {
            if (connection != null) {
                VpnLog.i("network changed — dropping the DoT connection")
                teardown()
            }
        }
    }

    /** Close the connection and abandon every in-flight query. */
    suspend fun close() {
        lock.withLock { teardown() }
        pending.values.forEach { it.cancel() }
        pending.clear()
    }
}
