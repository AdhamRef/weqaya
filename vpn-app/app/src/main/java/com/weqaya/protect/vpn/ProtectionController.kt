package com.weqaya.protect.vpn

import android.content.Context
import android.content.Intent
import android.net.VpnService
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

    /**
     * Whether Android will let us start the tunnel without asking the user.
     *
     * `VpnService.prepare` returns an Intent the *first* time (the system consent
     * dialog, which only an Activity may show) and null once consent is granted.
     * Consent survives reboots, which is what makes auto-start-on-boot possible.
     * It is revoked if another VPN app takes over.
     */
    fun consentIntent(): Intent? = VpnService.prepare(context)

    fun hasConsent(): Boolean = consentIntent() == null

    fun start() {
        context.startService(
            Intent(context, WeqayaVpnService::class.java).setAction(WeqayaVpnService.ACTION_START),
        )
    }

    /**
     * @param userInitiated separates "the user turned it off" from "it died".
     * Only the latter is an incident worth alerting a parent about, and getting
     * this wrong in either direction destroys trust in the alerts.
     */
    fun stop(userInitiated: Boolean = true) {
        context.startService(
            Intent(context, WeqayaVpnService::class.java)
                .setAction(WeqayaVpnService.ACTION_STOP)
                .putExtra(WeqayaVpnService.EXTRA_USER_INITIATED, userInitiated),
        )
    }
}
