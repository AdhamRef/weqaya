package com.weqaya.protect.vpn

import android.content.Context
import android.provider.Settings
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Detects Android's own "Private DNS" setting, which interacts badly with this
 * tunnel and — in one mode — defeats it completely.
 *
 * This is the sharpest edge in the whole app, so the mechanism is worth stating
 * plainly. Private DNS is applied by the platform *on top of* a VPN, not
 * underneath it, and its validation deliberately still runs for VPN networks:
 *
 *  - [Mode.Off] — the system resolver sends plain DNS to our in-tunnel address.
 *    We answer. Everything works, and this is the common case on the phones this
 *    app exists for (the ones that hide the setting).
 *
 *  - [Mode.Opportunistic] ("Automatic") — the system probes *our* tunnel address
 *    on port 853 first. Nothing is listening there, the probe fails, and it
 *    falls back to plain DNS on 53. We answer. Works, with a one-off delay.
 *
 *  - [Mode.Strict] (a hostname is set) — the killer. The platform ignores our
 *    `addDnsServer` and resolves via the user's chosen DoT hostname instead. It
 *    also filters its server list against what our tunnel can reach, and since
 *    we deliberately route only a single /32, the answer is "nothing". The
 *    result is a resolver with no usable servers and no cleartext fallback:
 *    DNS stops working device-wide, and the user blames us.
 *
 * There is a pleasing irony worth remembering: a phone in strict mode can
 * already do everything this app does, natively and better. The right advice is
 * not "turn it off so our app works" — it's "you don't need the app; point that
 * setting at your own profile," which is exactly what the website teaches.
 */
@Singleton
class PrivateDnsDetector @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    companion object {
        private const val NEXTDNS = ".dns.nextdns.io"

        /** `My-Phone-abc123.dns.nextdns.io.` → `my-phone-abc123.dns.nextdns.io`. */
        private fun clean(host: String) = host.trim().trimEnd('.').lowercase()

        /**
         * Whether a Private DNS name reaches this profile. NextDNS lets a device
         * name come before the id (`name-abc123.dns.nextdns.io`), and keyboards
         * leave stray spaces and capitals: all of them filter exactly the same.
         */
        fun sameProfile(specifier: String, dnsHostname: String): Boolean {
            val set = clean(specifier)
            val own = clean(dnsHostname)
            return set == own || (own.endsWith(NEXTDNS) && set.endsWith("-$own"))
        }
    }

    enum class Mode { Off, Opportunistic, Strict }

    /**
     * Read via Settings.Global rather than ConnectivityManager's LinkProperties.
     *
     * LinkProperties would tell us about the *active* network, which during our
     * own startup is a moving target — and `isPrivateDnsActive` reflects
     * whether DoT validated, not what the user chose. This setting is the user's
     * intent, is stable, needs no permission, and exists on every API we support
     * (the constants are only public from 28, hence the literals).
     */
    fun mode(): Mode = when (
        Settings.Global.getString(context.contentResolver, "private_dns_mode")
    ) {
        "hostname" -> Mode.Strict
        "opportunistic" -> Mode.Opportunistic
        // "off", null, or an OEM value we don't recognise. Treating unknown as
        // Off is the safe default: it shows no warning and protection still
        // works in every mode except Strict, which we do recognise by name.
        else -> Mode.Off
    }

    /** The DoT hostname the user has set, when in strict mode. */
    fun strictHostname(): String? =
        Settings.Global.getString(context.contentResolver, "private_dns_specifier")
            ?.takeIf { mode() == Mode.Strict && it.isNotBlank() }

    /**
     * True when the phone's own setting will override us and break resolution.
     *
     * One benign exception: if the user already points Private DNS at *their own
     * NextDNS profile*, they are protected by the platform itself — better than
     * we could manage — and there is nothing to warn about.
     */
    fun conflictsWith(dnsHostname: String): Boolean {
        val specifier = strictHostname() ?: return false
        return !sameProfile(specifier, dnsHostname)
    }

    /** True when Private DNS is already doing our job, correctly, on its own. */
    fun alreadyProtectedBySystem(dnsHostname: String): Boolean =
        strictHostname()?.let { sameProfile(it, dnsHostname) } == true
}
