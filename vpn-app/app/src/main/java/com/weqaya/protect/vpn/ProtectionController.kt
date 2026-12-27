package com.weqaya.protect.vpn

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.VpnService
import android.os.UserManager
import androidx.core.content.ContextCompat
import com.weqaya.protect.domain.model.ProtectionState
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The single source of truth for whether protection is on, and the only way the
 * rest of the app is allowed to start or stop it.
 *
 * Why this exists rather than ViewModels talking to the service directly: the
 * service is started, killed, revoked, and restarted by the system behind our
 * back. If each screen tracked that itself they would disagree, and the one
 * thing this app must never do is show a green shield while protection is
 * actually off — that is worse than showing nothing, because the user stops
 * checking.
 *
 * The service owns the writes; everyone else observes.
 */
@Singleton
class ProtectionController @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val _state = MutableStateFlow<ProtectionState>(ProtectionState.Off)
    val state: StateFlow<ProtectionState> = _state.asStateFlow()

    /** Set by [WeqayaVpnService] only. */
    internal fun update(state: ProtectionState) {
        _state.value = state
    }

    private val _alwaysOn = MutableStateFlow<Boolean?>(null)

    /**
     * Whether Android itself keeps the tunnel up ("Always-on VPN"). Null when it
     * can't be known — before API 29, or while no tunnel is running.
     */
    val alwaysOn: StateFlow<Boolean?> = _alwaysOn.asStateFlow()

    private val _otherVpn = MutableStateFlow(false)

    /** Another app holds the VPN slot (usually set as Always-on), so ours can't start. */
    val otherVpn: StateFlow<Boolean> = _otherVpn.asStateFlow()

    internal fun updateOtherVpn(value: Boolean) {
        _otherVpn.value = value
    }

    private val _dnsBypass = MutableStateFlow<String?>(null)

    /**
     * The Private DNS name that is really answering instead of us, or null. Set
     * only from evidence ([FilterEvidence]), never from the setting alone: plenty
     * of phones carry an old value there while protection works perfectly.
     */
    val dnsBypass: StateFlow<String?> = _dnsBypass.asStateFlow()

    internal fun updateDnsBypass(host: String?) {
        _dnsBypass.value = host
    }

    /** Installed by the service while a tunnel is up; nobody else can ask Android. */
    @Volatile internal var alwaysOnProbe: (() -> Unit)? = null

    /** Android doesn't announce the switch, so ask again when the user comes back. */
    fun refreshAlwaysOn() {
        alwaysOnProbe?.invoke()
    }

    internal fun updateAlwaysOn(value: Boolean?) {
        _alwaysOn.value = value
    }

    /**
     * Whether Android will let us start the tunnel without asking the user.
     *
     * `VpnService.prepare` returns an Intent the *first* time (the system consent
     * dialog, which only an Activity may show) and null once consent is granted.
     * Consent survives reboots, which is what makes auto-start-on-boot possible.
     * It is revoked if another VPN app takes over.
     */
    fun consentIntent(): Intent? = VpnService.prepare(context)

    /**
     * Whether the VPN app-op is already held.
     *
     * Defaults to **false** if `prepare()` throws — seen on vendor builds with a
     * stubbed VPN subsystem. False is the only safe default: the foreground
     * service type we declare is granted only alongside this op, so a wrong
     * `true` turns into a `ForegroundServiceTypeNotAllowedException` crash a
     * moment later. False instead sends the user through the consent dialog,
     * where the platform can say no out loud.
     */
    fun hasConsent(): Boolean = try {
        consentIntent() == null
    } catch (e: Exception) {
        VpnLog.e("VpnService.prepare threw; assuming no consent", e)
        false
    }

    /** Why Android refused, asked right after it did. See [VpnRefusal.judge]. */
    fun refusal(shownMs: Long, before: VpnRefusal?): VpnRefusal = VpnRefusal.judge(
        restricted = runCatching {
            context.getSystemService(UserManager::class.java).hasUserRestriction(UserManager.DISALLOW_CONFIG_VPN)
        }.getOrDefault(false),
        otherVpn = anotherVpnRunning(),
        shownMs = shownMs,
        before = before,
    )

    /** Ours can't be the one: without the permission it has no tunnel. */
    private fun anotherVpnRunning(): Boolean = runCatching {
        val manager = context.getSystemService(ConnectivityManager::class.java)
        @Suppress("DEPRECATION") // The replacement only reports later, through a callback.
        manager.allNetworks.any {
            manager.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true
        }
    }.getOrDefault(false)

    /**
     * Start the tunnel.
     *
     * `startForegroundService`, never `startService`. The difference is not
     * stylistic and it was the bug behind "the app closes right after I turn
     * protection on":
     *
     *  - From API 26, plain `startService` from a process that isn't foreground
     *    throws `IllegalStateException`. Both callers that matter most — the
     *    watchdog and the boot receiver — are background by definition, so the
     *    recovery paths were throwing on every phone, and the throw surfaced as
     *    the app disappearing.
     *  - `startForegroundService` also opens the short grace window in which the
     *    system expects `startForeground()` and won't reap the process. Plain
     *    `startService` grants no such window, so a ROM that was mid-cleanup
     *    could kill us between the two calls.
     *
     * The call can still legitimately fail (Android 12+ refuses a background
     * start without an exemption — see [OemPowerManager]), so it is guarded: a
     * failed start must leave the UI honest, never crash the process.
     *
     * @return true when the service was asked to start.
     */
    fun start(): Boolean {
        // Without consent the service can't promote itself, and a service
        // started with startForegroundService that never does is killed by
        // Android a few seconds later — taking the app with it.
        if (!hasConsent()) {
            VpnLog.w("start skipped: no VPN consent")
            return false
        }
        return dispatch(
            Intent(context, WeqayaVpnService::class.java).setAction(WeqayaVpnService.ACTION_START),
        )
    }

    /**
     * @param userInitiated separates "the user turned it off" from "it died".
     * Only the latter is an incident worth alerting a parent about, and getting
     * this wrong in either direction destroys trust in the alerts.
     */
    fun stop(userInitiated: Boolean = true): Boolean {
        val up = state.value is ProtectionState.On || state.value == ProtectionState.Connecting
        // On by the phone's own setting alone ([SystemProtection]): there is no service.
        val alone = (state.value as? ProtectionState.On)?.native == true
        if (!serviceAlive && (!up || alone)) {
            // Asking a service that isn't running to stop would start it, and Android
            // kills an app whose service starts without a notification.
            update(ProtectionState.Off)
            return true
        }
        return dispatch(
            Intent(context, WeqayaVpnService::class.java)
                .setAction(WeqayaVpnService.ACTION_STOP)
                .putExtra(WeqayaVpnService.EXTRA_USER_INITIATED, userInitiated),
        )
    }

    /** Set by the service: it can be alive with no tunnel, waiting to bring one back. */
    @Volatile internal var serviceAlive = false

    /**
     * Rebuild the tunnel, on the chosen protection, inside the running service.
     *
     * Never a stop followed by a start: whoever asked can disappear between the two
     * (leaving the screen used to do it), and the phone stayed unprotected.
     */
    fun reconnect(): Boolean = hasConsent() && dispatch(
        Intent(context, WeqayaVpnService::class.java).setAction(WeqayaVpnService.ACTION_RECONNECT),
    )

    private fun dispatch(intent: Intent): Boolean = try {
        ContextCompat.startForegroundService(context, intent)
        true
    } catch (e: Exception) {
        // ForegroundServiceStartNotAllowedException (API 31+) when we're in the
        // background without an exemption, IllegalStateException on older
        // releases. Either way the tunnel isn't coming up, and the one thing we
        // must not do is take the app down with it.
        VpnLog.e("could not start the VPN service: ${e.javaClass.simpleName}", e)
        false
    }
}
