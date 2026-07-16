package com.weqaya.protect.vpn

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import com.weqaya.protect.R
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.io.FileInputStream
import java.io.FileOutputStream
import javax.inject.Inject

/**
 * The local DNS tunnel. This is the app.
 *
 * ─────────────────────────── WHAT THIS DOES NOT DO ───────────────────────────
 * It is not a VPN in the sense users know. It carries no browsing traffic, has
 * no remote server, and cannot see a single site anyone visits. Weqaya operates
 * no tunnel endpoint and never will.
 *
 * The trick is in [configure]: the tunnel claims exactly ONE route — the address
 * of a resolver that exists only inside this phone. Everything else on the
 * device — every page, video, and message — has no route into the tunnel and
 * goes straight out to the internet as if this app weren't installed. The only
 * packets we ever see are DNS queries, and each one is forwarded over TLS to the
 * user's own NextDNS profile, which is what actually enforces the blocking.
 *
 * That is the entire mechanism, and it's why the privacy claim on the website is
 * a structural fact rather than a promise: there is no code path here that
 * *could* send browsing data anywhere, because the packets never arrive.
 *
 * This exists because Private DNS — the setting that would do exactly this,
 * built into Android — is hidden or crippled on many of the phones our users
 * actually own (Infinix, Tecno, Oppo, Redmi, Realme). VpnService is the only
 * other way an app is allowed to set the system resolver.
 * ─────────────────────────────────────────────────────────────────────────────
 */
@AndroidEntryPoint
class WeqayaVpnService : VpnService() {

    companion object {
        const val ACTION_START = "com.weqaya.protect.START"
        const val ACTION_STOP = "com.weqaya.protect.STOP"
        const val EXTRA_USER_INITIATED = "user_initiated"

        /**
         * The tunnel's private world.
         *
         * 10.111.222.0/24 is RFC 1918 space picked to be somewhere a home router
         * realistically won't be (unlike 192.168.x or 10.0.0.x). A collision
         * would silently blackhole the user's own LAN.
         */
        private const val TUN_ADDRESS = "10.111.222.1"
        private const val TUN_PREFIX = 24

        /**
         * The resolver every app on the phone will be told to use. It isn't a
         * real machine — nothing listens on it. It's an address whose only
         * purpose is to be the one destination routed into this tunnel, so we
         * can pick the packets up.
         */
        private const val TUN_DNS = "10.111.222.2"

        private const val DNS_PORT = 53
        private const val MTU = 1500
        /** Comfortably over the 1500 MTU, so a read is never truncated. */
        private const val READ_BUFFER = 32_767

        /**
         * Fallback cadence until the server states its own. Must stay well under
         * the server's staleness window or live devices would look dead; it is
         * also a radio wake-up, so it must not be tightened casually.
         */
        private const val DEFAULT_HEARTBEAT_MS = 5 * 60_000L
    }

    @Inject lateinit var controller: ProtectionController
    @Inject lateinit var profiles: ProfileRepository
    @Inject lateinit var devices: DeviceRepository
    @Inject lateinit var store: WeqayaStore
    @Inject lateinit var notifications: Notifications

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var tunnel: ParcelFileDescriptor? = null
    private var dot: DotClient? = null
    private var pump: Job? = null
    private var heartbeat: Job? = null
    private var activeProfile: Profile? = null

    /** Serialises writes back to the tun: many queries resolve concurrently. */
    private val writeLock = Mutex()

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                val userInitiated = intent.getBooleanExtra(EXTRA_USER_INITIATED, true)
                shutdown(if (userInitiated) StopReason.User else StopReason.Error)
                return START_NOT_STICKY
            }
            else -> start()
        }

        // START_STICKY is the whole reason this app can promise to stay up: when
        // an aggressive ROM kills us, the system recreates the service with a
        // null intent, and [start] brings the tunnel back without the user
        // touching anything. The null-intent path is the *normal* path here, not
        // an edge case.
        return START_STICKY
    }

    private fun start() {
        if (pump?.isActive == true) return

        // ── Foreground FIRST, synchronously, before any suspending work. ──
        //
        // When we're started from the background (boot, or the watchdog), the
        // system puts us on a temporary allowlist that lasts only moments and
        // then kills the process unless we've promoted ourselves. Reading the
        // profile from DataStore first — as this did — spends that window on
        // disk I/O and loses the race on a slow phone, intermittently, which is
        // the worst way to find a bug like this.
        //
        // Consent is a precondition of the type we declare, so bail before
        // touching startForeground() if it's gone (revoked while we were dead).
        if (!controller.hasConsent()) {
            controller.update(ProtectionState.Failed(StopReason.Revoked))
            stopSelf()
            return
        }

        // Generic text: the profile name isn't loaded yet, and it isn't worth
        // the window. The notification is updated with it below.
        startForegroundCompat(null)
        controller.update(ProtectionState.Connecting)

        scope.launch {
            // Read from cache, never the network: a phone that reboots out of
            // coverage must still come up protected.
            val profile = profiles.selectedProfile.first()
            if (profile == null) {
                // No profile chosen — nothing to protect with. Not an incident.
                controller.update(ProtectionState.Off)
                stopForegroundCompat()
                stopSelf()
                return@launch
            }
            activeProfile = profile
            // Now that we know the profile, name it in the ongoing notice.
            startForegroundCompat(profile.displayName)

            val descriptor = configure(profile)
            if (descriptor == null) {
                controller.update(ProtectionState.Failed(StopReason.Error))
                stopForegroundCompat()
                stopSelf()
                return@launch
            }
            tunnel = descriptor

            val client = DotClient(
                hostname = profile.dnsHostname,
                protectSocket = { socket -> protect(socket) },
                scope = scope,
            )
            dot = client

            val since = store.protectionSince.first() ?: System.currentTimeMillis()
            store.setProtectionSince(since)
            controller.update(ProtectionState.On(profile, since))

            pump = scope.launch { pump(descriptor, client) }
            heartbeat = scope.launch { heartbeatLoop(profile) }
        }
    }

    /**
     * Tell the dashboard we're still alive, every few minutes.
     *
     * This lives in the service rather than in WorkManager because WorkManager's
     * minimum periodic interval is 15 minutes — longer than the window in which
     * the server declares a device stale, so it could never keep one green. The
     * service is alive exactly when beats are needed, which makes it the honest
     * place for the loop. WorkManager still runs the *watchdog* ([WatchdogWorker]),
     * whose job is the opposite: noticing when this loop is gone.
     */
    private suspend fun heartbeatLoop(profile: Profile) {
        // Beat immediately so the dashboard turns green now, not in five minutes.
        var interval = beat(profile) ?: DEFAULT_HEARTBEAT_MS
        while (scope.isActive) {
            kotlinx.coroutines.delay(interval)
            interval = beat(profile) ?: interval
        }
    }

    /** @return the server's requested next interval, or null to keep the current one. */
    private suspend fun beat(profile: Profile): Long? {
        val outcome = runCatching {
            devices.sendHeartbeat(profile.profileId, vpnRunning = true)
        }.getOrNull() ?: return null

        // An expired session is worth telling the user about — their dashboard
        // has gone blind. But protection itself keeps running: the tunnel needs
        // no server, and tearing it down over a *reporting* failure would be
        // exactly backwards.
        if (outcome is com.weqaya.protect.domain.Outcome.Failure.Auth) {
            notifications.sessionExpired()
            return null
        }
        return (outcome as? com.weqaya.protect.domain.Outcome.Ok)?.value
    }

    /**
     * Build the tunnel.
     *
     * Every line here is load-bearing for the privacy claim; see the note on
     * [addRoute] in particular.
     */
    private fun configure(profile: Profile): ParcelFileDescriptor? = runCatching {
        Builder()
            // Shown verbatim in Android's own VPN settings screen, so it has to
            // be the name the user knows us by.
            .setSession(getString(R.string.app_name))
            .setMtu(MTU)
            .addAddress(TUN_ADDRESS, TUN_PREFIX)

            // Point the whole system's resolver at our in-tunnel address.
            .addDnsServer(TUN_DNS)

            // ─────────────────── THE LINE THAT MAKES THIS LOCAL ───────────────────
            // A /32 to the resolver, and nothing else. No 0.0.0.0/0.
            //
            // Because the tunnel claims only this one address, the kernel sends
            // us DNS and *only* DNS. Every other packet the phone emits has no
            // matching route and leaves over the normal network, untouched and
            // unseen by us.
            //
            // Adding a default route here would silently convert this app from a
            // DNS switch into a real VPN that intercepts everything — the exact
            // thing we tell users we don't do. Do not add routes to this builder.
            // ──────────────────────────────────────────────────────────────────────
            .addRoute(TUN_DNS, 32)

            // Exclude ourselves from our own tunnel. This is not tidiness — it's
            // a deadlock fix. Resolving `<profile>.dns.nextdns.io` to open the
            // DoT connection is itself a DNS lookup; inside the tunnel it would
            // arrive back at us, and we'd need the connection we're trying to
            // open in order to answer it. Excluded, our lookups use the system's
            // real resolver and the cycle is broken.
            .addDisallowedApplication(packageName)

            .setConfigureIntent(
                android.app.PendingIntent.getActivity(
                    this,
                    0,
                    Intent(this, com.weqaya.protect.MainActivity::class.java),
                    android.app.PendingIntent.FLAG_UPDATE_CURRENT or
                        android.app.PendingIntent.FLAG_IMMUTABLE,
                ),
            )
            // Blocking reads: this pump owns a thread and parks on read() rather
            // than spinning.
            .setBlocking(true)
            .establish()
    }.getOrNull()

    /**
     * Read DNS queries off the tunnel, resolve each over DoT, write the answer
     * back.
     */
    private suspend fun pump(descriptor: ParcelFileDescriptor, client: DotClient) {
        val input = FileInputStream(descriptor.fileDescriptor)
        val output = FileOutputStream(descriptor.fileDescriptor)
        val buffer = ByteArray(READ_BUFFER)

        try {
            while (scope.isActive) {
                // Blocks until a packet arrives. Cancellation can't interrupt a
                // native read, so [shutdown] closes the descriptor instead —
                // which makes this throw, and that is the intended exit.
                val read = input.read(buffer)
                if (read <= 0) continue

                val query = IpPacket.parseUdp(buffer, read) ?: continue
                if (query.destPort != DNS_PORT) continue

                // Copy: `buffer` is reused by the next read immediately, and the
                // coroutine below outlives this iteration.
                val datagram = query.copy(payload = query.payload.copyOf())

                // Each query resolves independently. Awaiting here would serialise
                // every lookup on the phone behind the slowest one — one stalled
                // query would freeze all browsing, which users would experience
                // as "this app broke my internet".
                scope.launch {
                    val answer = client.query(datagram.payload) ?: return@launch
                    val packet = IpPacket.buildUdpResponse(datagram, answer)
                    writeLock.withLock {
                        runCatching { output.write(packet) }
                    }
                }
            }
        } catch (e: Exception) {
            // Reaching here with the scope still active means the tunnel died on
            // its own — revoked, or the ROM pulled the rug. That's an incident.
            if (scope.isActive) shutdown(StopReason.Killed)
        }
    }

    /**
     * The user revoked consent in Settings, or another VPN app took the slot.
     * Android has already torn the tunnel down by the time this runs.
     */
    override fun onRevoke() {
        shutdown(StopReason.Revoked)
        super.onRevoke()
    }

    private fun shutdown(reason: StopReason) {
        val profile = activeProfile
        pump?.cancel()
        pump = null
        heartbeat?.cancel()
        heartbeat = null

        // Closing the descriptor is what unblocks the pump's native read().
        runCatching { tunnel?.close() }
        tunnel = null

        val client = dot
        dot = null

        controller.update(
            if (reason == StopReason.User) ProtectionState.Off else ProtectionState.Failed(reason),
        )

        // Turning it off yourself is not an incident. Anything else is, and is
        // the moment a parent needs to hear about.
        if (reason != StopReason.User) notifications.protectionStopped()

        // Deliberately on a scope that outlives this service's own: the report
        // and the cleanup must still finish after stopSelf().
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
            runCatching { client?.close() }
            store.setProtectionSince(null)
            runCatching { devices.reportProtectionStopped(profile?.profileId, reason) }
        }

        stopForegroundCompat()
        stopSelf()
    }

    /**
     * Promote to foreground.
     *
     * The type is `systemExempted`, and the reasoning is worth recording because
     * the obvious readings are both wrong:
     *
     *  - VpnService is NOT exempt from Android 14's requirement to declare a
     *    type. Calling startForeground() without one throws
     *    MissingForegroundServiceTypeException. The docs' "VPN apps are exempt"
     *    language means they *qualify for the type named systemExempted* — not
     *    that they may skip declaring one.
     *  - `dataSync` would look reasonable and is a trap: Android 15 caps it at
     *    6 hours per 24 and then calls onTimeout(). Protection that silently
     *    expires overnight is the worst bug this app could ship.
     *  - `specialUse` would work but demands a Play Console justification review
     *    we don't need, since VPN consent already qualifies us here.
     *
     * The platform grants this type only once OP_ACTIVATE_VPN is held — i.e.
     * after the user consents. Callers must have checked [ProtectionController.hasConsent]
     * first, or this throws ForegroundServiceTypeNotAllowedException.
     */
    private fun startForegroundCompat(profileName: String?) {
        notifications.ensureChannels()
        val notification = notifications.foreground(profileName)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                Notifications.ID_FOREGROUND,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED,
            )
        } else {
            startForeground(Notifications.ID_FOREGROUND, notification)
        }
    }

    private fun stopForegroundCompat() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(Service.STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
    }

    override fun onDestroy() {
        scope.cancel()
        runCatching { tunnel?.close() }
        super.onDestroy()
    }
}
