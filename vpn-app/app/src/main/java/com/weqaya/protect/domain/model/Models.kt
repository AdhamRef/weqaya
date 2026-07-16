package com.weqaya.protect.domain.model

/**
 * A NextDNS profile the signed-in account owns.
 *
 * Nothing here is secret: the profile id *is* the DNS address, which is why it
 * can live on the device and be shown in the UI without care.
 */
data class Profile(
    val profileId: String,
    /** DoT server name, e.g. "abc123.dns.nextdns.io". Also the TLS SNI + cert identity. */
    val dnsHostname: String,
    val displayName: String,
)

data class Account(
    val id: String,
    val name: String,
    val phone: String,
)

/**
 * What the shield on the home screen shows.
 *
 * Deliberately a sealed hierarchy rather than a boolean: "off", "coming up" and
 * "died on its own" need visibly different treatment, and a boolean would have
 * collapsed the last one into the first — which is the exact case a parent
 * needs to be told about.
 */
sealed interface ProtectionState {
    /** Never started, or the user turned it off. */
    data object Off : ProtectionState

    /** Consent granted, tunnel coming up. */
    data object Connecting : ProtectionState

    data class On(
        val profile: Profile,
        /** Epoch millis the tunnel came up — drives "متصل منذ". */
        val since: Long,
    ) : ProtectionState

    /** The tunnel went down on its own (revoked, killed by the ROM, or crashed). */
    data class Failed(val reason: StopReason) : ProtectionState
}

/**
 * Why protection ended. Sent to /api/mobile/protection-stopped, and chooses the
 * Arabic copy the user sees — "another VPN took over" needs different advice
 * from "your phone killed us in the background".
 */
enum class StopReason(val wire: String) {
    /** The user turned it off. Not an incident — no alert. */
    User("user"),

    /** Consent withdrawn, or another VPN app took the slot. */
    Revoked("revoked"),

    /** The ROM killed the service. The case this whole app has to survive. */
    Killed("killed"),

    Error("error"),
}
