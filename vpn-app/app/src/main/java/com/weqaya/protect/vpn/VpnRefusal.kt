package com.weqaya.protect.vpn

/**
 * Why Android didn't give us the VPN permission.
 *
 * Its approval page closes by itself, showing nothing, when another app is the phone's
 * "Always-on VPN" or when VPNs are not allowed on the phone at all. Both reach us as the
 * same "cancelled" as a tap on Cancel, so asking to try again sent people round in circles.
 *
 * @property step the name the server knows it by (lib/followup.ts).
 */
enum class VpnRefusal(val step: String) {
    /** Another VPN is running, so it holds the slot. */
    OtherVpn("vpnOther"),

    /** The page closed before anyone could answer it: most often another Always-on app. */
    Closed("vpnClosed"),

    /** A parental control, a work profile, or a phone without VPN support. */
    NotAllowed("vpnNotAllowed"),

    /** They read it and tapped Cancel. */
    Declined("vpnDeclined");

    companion object {
        /** Quicker than anyone reads the page and answers. */
        const val AT_ONCE_MS = 1_500L

        /**
         * @param shownMs how long the page was away with the answer.
         * @param before what we said last time. Refused twice, it isn't a slip of the finger:
         *   Android can also turn down a tap on OK, and that looks the same from here.
         */
        fun judge(restricted: Boolean, otherVpn: Boolean, shownMs: Long, before: VpnRefusal?): VpnRefusal = when {
            restricted -> NotAllowed
            otherVpn -> OtherVpn
            shownMs < AT_ONCE_MS || before != null -> Closed
            else -> Declined
        }
    }
}
