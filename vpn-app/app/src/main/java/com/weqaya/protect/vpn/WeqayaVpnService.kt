package com.weqaya.protect.vpn

import android.app.Service
import android.content.Intent
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.weqaya.protect.guard.Guard
import android.content.pm.ServiceInfo
import android.net.ConnectivityManager
import android.net.Network
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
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
        const val ACTION_RECONNECT = "com.weqaya.protect.RECONNECT"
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

        /** Bringing a lost tunnel back: soon at first, then no more than once a minute. */
        private const val RECOVER_FIRST_MS = 1_500L
        private const val RECOVER_MAX_MS = 60_000L
        /** Between two cards asking to turn protection back on. */
        private const val ASK_AGAIN_MS = 2 * 60_000L
        /** Losses this close together count as one tug-of-war with another VPN app. */
        private const val RECOVER_CALM_MS = 10 * 60_000L

        internal fun recoverDelay(attempt: Int): Long =
            (RECOVER_FIRST_MS shl attempt.coerceIn(0, 10)).coerceAtMost(RECOVER_MAX_MS)

        private const val MTU = 1500
        /** Comfortably over the 1500 MTU, so a read is never truncated. */
        private const val READ_BUFFER = 32_767

        /**
         * Fallback cadence until the server states its own. Must stay well under
         * the server's staleness window or live devices would look dead; it is
         * also a radio wake-up, so it must not be tightened casually.
         */
        private const val DEFAULT_HEARTBEAT_MS = 5 * 60_000L

        private const val BYPASS_CHECK_MS = 15_000L
    }

    @Inject lateinit var controller: ProtectionController
    @Inject lateinit var profiles: ProfileRepository
    @Inject lateinit var devices: DeviceRepository
    @Inject lateinit var store: WeqayaStore
    @Inject lateinit var notifications: Notifications
    @Inject lateinit var privateDns: PrivateDnsDetector
    @Inject lateinit var guard: Guard
    @Inject lateinit var openSteps: com.weqaya.protect.guard.OpenSteps
    @Inject lateinit var requests: com.weqaya.protect.guard.RequestCenter
    @Inject lateinit var messages: com.weqaya.protect.domain.repository.MessageRepository
    @Inject lateinit var guardWatcher: com.weqaya.protect.guard.GuardWatcher

    /**
     * Why a scope needs this, and why its absence was a process-killer.
     *
     * `SupervisorJob` stops a failed child from cancelling its siblings — but it
     * does NOT stop the failure escaping. With no handler installed, the exception
     * travels to the thread's default uncaught handler, which kills the whole
     * process. And [pump] launches one unguarded child *per DNS query*, so any
     * single malformed packet or odd upstream answer took the app down with it —
     * moments after protection came up, which is precisely when queries start
     * flowing.
     *
     * The tunnel is worth more than any one lookup. A failed query is dropped and
     * the asking app retries, exactly as it would for a lost UDP packet.
     */
    private val scope = CoroutineScope(
        SupervisorJob() + Dispatchers.IO + CoroutineExceptionHandler { _, error ->
            VpnLog.e("unhandled failure inside the tunnel — dropped, not fatal", error)
        },
    )
    private var tunnel: ParcelFileDescriptor? = null
    private var dot: DotClient? = null
    private var pump: Job? = null
    private var heartbeat: Job? = null
    private var guardJob: Job? = null
    private var activeProfile: Profile? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    /** Serialises writes back to the tun: many queries resolve concurrently. */
    private val writeLock = Mutex()

    /** Serialises bring-up and mode switches. */
    private val modeLock = Mutex()

    @Volatile private var running = false
    @Volatile private var nativeMode = false
    private var dnsObserver: ContentObserver? = null

    override fun onCreate() {
        super.onCreate()
        controller.serviceAlive = true
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        VpnLog.i("onStartCommand action=${intent?.action ?: "null (sticky restart)"} flags=$flags")

        when (intent?.action) {
            ACTION_STOP -> {
                // An approved request lifts the lock before it asks (RequestCenter), so
                // while it holds nothing is entitled to stop protection.
                if (guard.locked) {
                    VpnLog.w("stop refused: protection is locked")
                    start(bySystem = false)
                    return START_STICKY
                }
                // Not up yet, or already ending: Android still expects the promotion.
                if (!running && controller.hasConsent()) startForegroundCompat(null)
                val userInitiated = intent.getBooleanExtra(EXTRA_USER_INITIATED, true)
                shutdown(if (userInitiated) StopReason.User else StopReason.Error)
                return START_NOT_STICKY
            }
            ACTION_RECONNECT -> reconnect()
            else -> start(bySystem = intent?.action == SERVICE_INTERFACE)
        }

        // START_STICKY is the whole reason this app can promise to stay up: when
        // an aggressive ROM kills us, the system recreates the service with a
        // null intent, and [start] brings the tunnel back without the user
        // touching anything. The null-intent path is the *normal* path here, not
        // an edge case.
        return START_STICKY
    }

    /** @param bySystem Android started us itself, because Always-on is set. */
    private fun start(bySystem: Boolean) {
        // Already up: a repeat start is the guard or watchdog nudging us after a
        // settings change, so just make sure we're in the right mode.
        if (running) {
            scope.launch { reevaluateMode() }
            return
        }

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
            VpnLog.w("start refused: no VPN consent")
            controller.update(ProtectionState.Failed(StopReason.Revoked))
            stopSelf()
            return
        }

        // Generic text: the profile name isn't loaded yet, and it isn't worth
        // the window. The notification is updated with it below.
        //
        // If this fails there is no tunnel to be had — the process would be
        // killed for holding a service it never promoted — so give up cleanly
        // rather than proceeding into a state the system is about to end.
        if (!startForegroundCompat(null)) {
            controller.update(ProtectionState.Failed(StopReason.Error))
            stopSelf()
            return
        }
        controller.update(ProtectionState.Connecting)
        running = true

        scope.launch {
            // Read from cache, never the network: a phone that reboots out of
            // coverage must still come up protected.
            val profile = profiles.selectedProfile.first()
            if (profile == null) {
                // No profile chosen — nothing to protect with. Not an incident.
                VpnLog.w("start aborted: no profile selected")
                running = false
                controller.update(ProtectionState.Off)
                stopForegroundCompat()
                stopSelf()
                return@launch
            }
            if (bySystem && !store.lockedNow() && store.protectionSince.first() == null) {
                // They were allowed to stop. Always-on would undo that at every reboot.
                VpnLog.i("always-on start ignored: protection was stopped on purpose")
                running = false
                controller.update(ProtectionState.Off)
                stopForegroundCompat()
                stopSelf()
                return@launch
            }
            activeProfile = profile
            // Now that we know the profile, name it in the ongoing notice.
            startForegroundCompat(profile.displayName)

            val ok = modeLock.withLock { bringUp(profile) }
            // Stopped while this was coming up: shutdown has cleaned up already.
            if (!running) return@launch
            if (!ok && !mayRecover()) {
                running = false
                controller.update(ProtectionState.Failed(StopReason.Error))
                stopForegroundCompat()
                stopSelf()
                return@launch
            }

            heartbeat = scope.launch { heartbeatLoop() }
            // The guard rides on this always-alive service.
            guardJob = scope.launch { guardWatcher.run() }
            watchPrivateDns()
            if (!ok) recover(StopReason.Error)
        }
    }

    /** A fresh tunnel on the chosen protection. The service and the guard never stop. */
    private fun reconnect() {
        if (!running) {
            start(bySystem = false)
            return
        }
        scope.launch {
            val ok = modeLock.withLock {
                val profile = profiles.selectedProfile.first() ?: activeProfile ?: return@withLock false
                activeProfile = profile
                controller.update(ProtectionState.Connecting)
                tearDownTunnel()
                nativeMode = false
                kotlinx.coroutines.delay(300)
                (running && bringUp(profile)).also { if (it) notifications.showRunning(profile.displayName) }
            }
            if (!ok) lose(StopReason.Error)
        }
    }

    /**
     * Bring protection up the right way for how the phone is set right now.
     *
     * When the phone's own Private DNS already points at this profile, the
     * platform does the filtering itself — and keeps doing it even if the app is
     * removed. A tunnel on top of it would break name lookups device-wide (see
     * [PrivateDnsDetector]), so in that case the service stays alive for the
     * heartbeat and the watch, without a tunnel.
     */
    private suspend fun bringUp(profile: Profile): Boolean {
        val since = store.protectionSince.first() ?: System.currentTimeMillis()
        store.setProtectionSince(since)

        if (privateDns.alreadyProtectedBySystem(profile.dnsHostname)) {
            nativeMode = true
            controller.updateAlwaysOn(null)
            controller.update(ProtectionState.On(profile, since, native = true))
            VpnLog.i("protected by the phone's Private DNS — no tunnel needed")
            return true
        }
        nativeMode = false

        if (!running) return false
        val descriptor = configure(profile) ?: return false
        tunnel = descriptor
        // A stop can land while Android builds the interface; it wins.
        if (!running) {
            tunnel = null
            runCatching { descriptor.close() }
            return false
        }
        VpnLog.i("tunnel established for ${profile.profileId}")

        val client = DotClient(
            hostname = profile.dnsHostname,
            protectSocket = { socket -> protect(socket) },
            scope = scope,
        )
        dot = client

        controller.update(ProtectionState.On(profile, since))
        publishAlwaysOn()
        controller.alwaysOnProbe = ::publishAlwaysOn
        evidence.reset()
        watchForBypass(profile)

        pump = scope.launch { pump(descriptor, client) }
        watchNetwork(client)
        return true
    }

    /** Close the tunnel without ending the service — used when switching modes. */
    private fun tearDownTunnel() {
        unwatchNetwork()
        stopBypassWatch()
        pump?.cancel()
        pump = null
        val descriptor = tunnel
        // Null first, so the pump knows the close was deliberate.
        tunnel = null
        runCatching { descriptor?.close() }
        val client = dot
        dot = null
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch { runCatching { client?.close() } }
    }

    private val evidence = FilterEvidence()
    private var bypassWatch: Job? = null
    private var judgedHost: String? = null

    /**
     * Another Private DNS name is set. Does it matter? Only if the phone's lookups
     * have stopped reaching the tunnel, so watch for them and say something only
     * when none arrive.
     */
    private fun watchForBypass(profile: Profile) {
        bypassWatch?.cancel()
        controller.updateDnsBypass(null)
        judgedHost = privateDns.strictHostname()
        val host = judgedHost?.takeIf { privateDns.conflictsWith(profile.dnsHostname) } ?: return
        bypassWatch = scope.launch {
            while (isActive && !evidence.filtering) {
                kotlinx.coroutines.delay(BYPASS_CHECK_MS)
                controller.updateDnsBypass(host.takeIf { evidence.bypassed() })
            }
            controller.updateDnsBypass(null)
        }
    }

    private fun stopBypassWatch() {
        controller.alwaysOnProbe = null
        bypassWatch?.cancel()
        bypassWatch = null
        controller.updateDnsBypass(null)
    }

    private fun publishAlwaysOn() {
        controller.updateAlwaysOn(
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) runCatching { isAlwaysOn }.getOrNull() else null,
        )
    }

    /** Switch between tunnel and Private DNS whenever the phone's setting changes. */
    private fun watchPrivateDns() {
        if (dnsObserver != null) return
        val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                scope.launch { reevaluateMode() }
            }
        }
        runCatching {
            contentResolver.registerContentObserver(Settings.Global.getUriFor("private_dns_mode"), false, observer)
            contentResolver.registerContentObserver(Settings.Global.getUriFor("private_dns_specifier"), false, observer)
            dnsObserver = observer
        }.onFailure { VpnLog.w("could not watch Private DNS", it) }
    }

    private fun unwatchPrivateDns() {
        val observer = dnsObserver ?: return
        dnsObserver = null
        runCatching { contentResolver.unregisterContentObserver(observer) }
    }

    private suspend fun reevaluateMode() = modeLock.withLock {
        val profile = activeProfile ?: return@withLock
        if (!running) return@withLock
        val wantNative = privateDns.alreadyProtectedBySystem(profile.dnsHostname)
        if (tunnel == null && !nativeMode) {
            // Waiting to come back, and something changed: try now.
            if (guard.locked && restore(profile)) guard.hideCard()
            return@withLock
        }
        if (wantNative == nativeMode) {
            // Still the tunnel, but the name may have changed: judge it afresh.
            if (!nativeMode && privateDns.strictHostname() != judgedHost) {
                evidence.reset()
                watchForBypass(profile)
            }
            return@withLock
        }
        VpnLog.i("Private DNS changed — switching to ${if (wantNative) "native" else "tunnel"}")
        tearDownTunnel()
        if (!bringUp(profile)) lose(StopReason.Error)
    }

    /**
     * Notice when the phone changes network, and drop the upstream connection.
     *
     * The tunnel itself survives a handover — the platform keeps the interface —
     * but the TLS session to the resolver does not, and it dies without closing.
     * Left alone, every lookup after switching from Wi-Fi to mobile data times out
     * until something happens to fail a write. That is the "it randomly stops
     * working" report, and it is invisible in the UI because the tunnel is still
     * genuinely up.
     *
     * Deliberately does not restart the tunnel: reacting to a network blip by
     * tearing protection down would turn a recoverable hiccup into an outage, and
     * on a phone that flaps between networks it would never stay up at all.
     */
    private fun watchNetwork(client: DotClient) {
        if (networkCallback != null) return
        val manager = getSystemService(ConnectivityManager::class.java) ?: return

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                scope.launch { client.reconnectOnNetworkChange() }
            }

            override fun onLost(network: Network) {
                scope.launch { client.reconnectOnNetworkChange() }
            }
        }

        // Guarded: a handful of vendor builds throw from here when the service is
        // starting during boot, before the connectivity stack is ready. Losing
        // the callback costs us proactive reconnects, not correctness — the write
        // failure path still recovers.
        try {
            manager.registerDefaultNetworkCallback(callback)
            networkCallback = callback
        } catch (e: Exception) {
            VpnLog.w("could not register the network callback", e)
        }
    }

    private fun unwatchNetwork() {
        val callback = networkCallback ?: return
        networkCallback = null
        runCatching {
            getSystemService(ConnectivityManager::class.java)?.unregisterNetworkCallback(callback)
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
    private suspend fun heartbeatLoop() {
        // Beat immediately so the dashboard turns green now, not in five minutes.
        var interval = beat() ?: DEFAULT_HEARTBEAT_MS
        while (scope.isActive) {
            kotlinx.coroutines.delay(interval)
            interval = beat() ?: interval
        }
    }

    /** @return the server's requested next interval, or null to keep the current one. */
    private suspend fun beat(): Long? {
        val profile = activeProfile ?: return null
        val left = runCatching { openSteps.now(nativeMode) }.getOrDefault(emptyList())
        val outcome = runCatching {
            devices.sendHeartbeat(profile.profileId, vpnRunning = tunnel != null || nativeMode, openSteps = left)
        }.getOrNull() ?: return null

        // An expired session is worth telling the user about — their dashboard
        // has gone blind. But protection itself keeps running: the tunnel needs
        // no server, and tearing it down over a *reporting* failure would be
        // exactly backwards.
        if (outcome is com.weqaya.protect.domain.Outcome.Failure.Auth) {
            notifications.sessionExpired()
            return null
        }
        val beat = (outcome as? com.weqaya.protect.domain.Outcome.Ok)?.value ?: return null
        beat.milestone?.let(notifications::milestone)
        runCatching { messages.heard(beat.replyAt) }
        // May end with this very service stopping; it runs on its own scope.
        if (beat.syncRequests) runCatching { requests.sync() }
        return beat.nextInMs
    }

    /**
     * Build the tunnel.
     *
     * Every line here is load-bearing for the privacy claim; see the note on
     * [addRoute] in particular.
     */
    private fun configure(profile: Profile): ParcelFileDescriptor? = try {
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
            // establish() returns null rather than throwing when the app is no
            // longer the prepared VPN — a race with another VPN app taking the
            // slot. Worth its own line in the log: it looks identical to a crash
            // from the outside, and the fix is completely different.
            .also {
                if (it == null) VpnLog.e("establish() returned null — VPN slot lost")
                // Null here almost always means another app holds the VPN as
                // "Always-on": tell the user, or the button seems to do nothing.
                controller.updateOtherVpn(it == null)
            }
    } catch (e: Exception) {
        // Builder throws IllegalArgumentException on a bad address/route, and
        // IllegalStateException when consent evaporated between our check and
        // here. Neither is recoverable, but neither may take the app down.
        VpnLog.e("failed to build the tunnel: ${e.javaClass.simpleName}", e)
        null
    }

    /** «وقفة»: whether a block deserves a quiet word. Sees names, keeps none. */
    private val pauseRules = PauseRules(android.os.SystemClock::elapsedRealtime)
    private val askingApp by lazy { AskingApp(this) }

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
                    val sight = pauseRules.sight(datagram.payload)
                    // Asked beside the lookup, while the socket is still open, so the
                    // answer never waits for it. Almost no name gets this far.
                    val asker = if (sight == PauseRules.Sight.Ordinary) null else async { askingApp.of(datagram) }
                    val answer = client.query(datagram.payload) ?: return@launch
                    evidence.answered(datagram.payload)
                    val packet = IpPacket.buildUdpResponse(datagram, answer)
                    writeLock.withLock {
                        runCatching { output.write(packet) }
                    }
                    if (asker != null && pauseRules.deserves(sight, asker.await(), answer)) notifications.pause()
                }
            }
        } catch (e: Exception) {
            // Reaching here with the scope still active means the tunnel died on
            // its own — revoked, or the ROM pulled the rug. That's an incident.
            if (scope.isActive && tunnel === descriptor) {
                VpnLog.e("tunnel read failed — treating as a kill", e)
                lose(StopReason.Killed)
            } else {
                VpnLog.d("pump exited during shutdown (expected)")
            }
        }
    }

    /**
     * The user revoked consent in Settings, or another VPN app took the slot.
     * Android has already torn the tunnel down by the time this runs.
     */
    override fun onRevoke() {
        VpnLog.w("onRevoke: consent withdrawn or another VPN took over")
        // No super call on the way to recovering: it stops the service.
        if (!lose(StopReason.Revoked)) super.onRevoke()
    }

    /* ── Losing the tunnel, and getting it back ── */

    private var recovery: Job? = null
    private var recoverAttempt = 0
    private var lastLossAt = 0L
    /** They have been told protection stopped, and not yet that it is back. */
    private var toldLost = false
    private var lastAskAt = 0L

    /**
     * While locked, the website build answers a lost tunnel by staying and bringing
     * it back. On Play, disconnecting in Settings is respected: protection stops and
     * a notification says so.
     */
    private fun mayRecover(): Boolean = BuildConfig.HARD_LOCK && guard.locked && activeProfile != null

    /** @return true when the service stays to recover. */
    private fun lose(reason: StopReason): Boolean {
        if (!running) return false
        if (!mayRecover()) {
            shutdown(reason)
            return false
        }
        recover(reason)
        return true
    }

    /**
     * The tunnel is gone — "Disconnect" in the system dialog, "Forget", another VPN
     * app, or the system. The service stays in the foreground, so the guard keeps
     * watching while it tries again.
     *
     * Disconnecting leaves our consent in place, so that heals without a word.
     * Forgetting removes it, and only the person can give it back: they are asked,
     * and the app, with the way to request a stop, stays reachable throughout.
     */
    private fun recover(reason: StopReason) {
        val profile = activeProfile ?: return
        tearDownTunnel()
        nativeMode = false
        controller.updateAlwaysOn(null)
        // Start over rather than trust a recovery that may be finishing with a tunnel
        // this very loss has just taken.
        recovery?.cancel()

        val now = android.os.SystemClock.elapsedRealtime()
        if (now - lastLossAt > RECOVER_CALM_MS) recoverAttempt = 0
        lastLossAt = now
        controller.update(ProtectionState.Connecting)
        recovery = scope.launch {
            while (running && guard.locked) {
                kotlinx.coroutines.delay(recoverDelay(recoverAttempt++))
                // The wait can end after an approved request: then it stays off.
                if (!guard.locked) break
                if (modeLock.withLock { running && guard.locked && restore(profile) }) {
                    VpnLog.i("protection is back after: $reason")
                    guard.hideCard()
                    if (toldLost) notifications.protectionResumed()
                    toldLost = false
                    return@launch
                }
                if (!running || !guard.locked) break
                if (!toldLost) {
                    toldLost = true
                    controller.update(ProtectionState.Failed(reason))
                    notifications.showWaiting()
                    notifications.protectionStopped()
                    launch { runCatching { devices.reportProtectionStopped(profile.profileId, reason) } }
                }
                val asked = android.os.SystemClock.elapsedRealtime()
                if (!controller.hasConsent() && (lastAskAt == 0L || asked - lastAskAt > ASK_AGAIN_MS)) {
                    lastAskAt = asked
                    guard.reopenApp()
                }
            }
            // Released while waiting: nothing left to bring back.
            if (running && !guard.locked) shutdown(StopReason.User)
        }
    }

    /** Call with [modeLock] held. */
    private suspend fun restore(profile: Profile): Boolean {
        if (tunnel != null || nativeMode) return true
        if (!controller.hasConsent() || !bringUp(profile)) return false
        notifications.showRunning(profile.displayName)
        return true
    }

    /**
     * The user swiped the app out of Recents.
     *
     * Overridden to do nothing but say so. The base implementation is already a
     * no-op for a started service and the manifest sets `stopWithTask="false"`,
     * but leaving this implicit is how the behaviour gets lost: on EMUI and MIUI,
     * swiping away is the single most common way protection dies, and someone
     * reading this class needs to see that keeping the tunnel up here is
     * deliberate and not an oversight.
     *
     * Notably we do NOT call stopSelf() — the whole point is that dismissing the
     * window is not a request to stop protecting the phone.
     */
    override fun onTaskRemoved(rootIntent: Intent?) {
        VpnLog.i("task removed from Recents — tunnel stays up")
        // No super call: ComponentCallbacks' default is harmless, but on a few
        // vendor builds Service.onTaskRemoved is where the ROM expects a stop.
    }

    private fun shutdown(reason: StopReason) {
        VpnLog.i("shutdown reason=$reason")
        val profile = activeProfile
        running = false
        nativeMode = false
        unwatchNetwork()
        unwatchPrivateDns()
        stopBypassWatch()
        controller.updateAlwaysOn(null)
        pump?.cancel()
        pump = null
        heartbeat?.cancel()
        heartbeat = null
        guardJob?.cancel()
        guardJob = null
        recovery?.cancel()
        recovery = null

        // Closing the descriptor is what unblocks the pump's native read().
        // Nulled first so the pump sees the close as deliberate.
        val descriptor = tunnel
        tunnel = null
        runCatching { descriptor?.close() }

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
    private fun startForegroundCompat(profileName: String?): Boolean = try {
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
        true
    } catch (e: Exception) {
        // This was an unguarded call, and it is the crash behind "the app closes
        // the moment I turn protection on". Three distinct throws land here:
        //
        //  - ForegroundServiceStartNotAllowedException (API 31+) — a background
        //    start with no exemption. Hit by the watchdog and by the sticky
        //    restart after a ROM kill, which is exactly when it hurts most.
        //  - ForegroundServiceTypeNotAllowedException (API 34+) — the
        //    systemExempted type without OP_ACTIVATE_VPN, i.e. consent vanished
        //    between the check above and this line.
        //  - Vendor-specific SecurityException/RemoteException from OEM
        //    notification managers. EMUI in particular throws here on builds
        //    where the notification channel was blocked by the user.
        //
        // Every one of them used to reach the default handler and kill the
        // process. Now the caller stops the service and the UI stays honest.
        VpnLog.e("startForeground failed: ${e.javaClass.simpleName}", e)
        false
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
        VpnLog.i("service destroyed")
        controller.serviceAlive = false
        // Before cancelling the scope: an unregistered callback leaks a binder
        // reference that outlives the process's own bookkeeping.
        unwatchNetwork()
        unwatchPrivateDns()
        running = false
        scope.cancel()
        runCatching { tunnel?.close() }
        super.onDestroy()
    }
}
