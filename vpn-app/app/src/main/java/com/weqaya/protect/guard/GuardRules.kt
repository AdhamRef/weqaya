package com.weqaya.protect.guard

import com.weqaya.protect.guard.Guard.SetupScreen

/**
 * Which screens the guard answers, and how. Pure, so every rule is tested
 * (GuardRulesTest).
 *
 * Screens are recognised by their Activity class, the only thing the system
 * reports. Pages Settings hosts inside a generic container (`SubSettings`) can't be
 * told apart, and are left alone rather than closing every Settings page.
 */
object GuardRules {

    enum class Verdict {
        None,
        /** Leave the page and explain. */
        Block,
        /** An app built to get around filtering. */
        Bypass,
        /**
         * The device-admin page. While it is open Android suspends our right to
         * show or open anything, so turning the screen off is the only answer left.
         */
        LockScreen,
    }

    /** See [Guard.guardOffered]. */
    fun offered(possible: Boolean, on: Boolean, wasOn: Boolean, greyed: Boolean, reportedGrey: Boolean): Boolean =
        possible && (on || !reportedGrey && (wasOn || !greyed))

    fun judge(pkg: String, cls: String, adminActive: Boolean, allowed: (SetupScreen) -> Boolean): Verdict {
        if (pkg in BYPASS_APPS) return Verdict.Bypass
        val p = pkg.lowercase()
        val c = cls.lowercase()
        val settings = p.contains("settings")

        // Deactivating the admin is the step before uninstalling, and Android's
        // "Deactivate & uninstall" button does both at once.
        if (c.contains("deviceadminadd")) {
            return if (adminActive && !allowed(SetupScreen.Admin)) Verdict.LockScreen else Verdict.None
        }

        val block = when {
            settings && c.contains("deviceadminsettings") -> adminActive

            // App info: uninstall, force stop, and every permission in one place.
            settings && c.contains("installedappdetails") || c.contains("applicationsdetailsactivity") ->
                !allowed(SetupScreen.AppInfo)

            // The guard's own switches.
            c.contains("usageaccess") || c.contains("overlaysettings") ||
                c.contains("drawoverlay") || c.contains("manageoverlay") -> !allowed(SetupScreen.Guard)

            // "Manage" has the Disconnect button. "Confirm" is the consent prompt:
            // ours, or another app's that would take the VPN slot.
            p == "com.android.vpndialogs" ->
                c.contains("manage") || c.contains("confirm") && !allowed(SetupScreen.VpnConsent)

            settings && c.contains("vpn") -> !allowed(SetupScreen.Vpn)

            // Another user or a private space runs without this app's tunnel.
            settings && (c.contains("usersettings") || c.contains("userdetails") || c.contains("privatespace")) -> true

            else -> false
        }
        return if (block) Verdict.Block else Verdict.None
    }

    /** Pages one or two taps from something above: look more often there. */
    fun isSensitive(pkg: String): Boolean = pkg.lowercase().let {
        it.contains("settings") || it.contains("packageinstaller") || it.contains("vpndialogs") || it.contains("securitycenter")
    }

    fun isAdminPage(cls: String): Boolean = cls.contains("deviceadminadd", ignoreCase = true)

    /**
     * Apps whose whole purpose — or a built-in switch — routes browsing around the
     * phone's filtering: Tor, censorship circumventers, and browsers with a built-in
     * VPN or cloud rendering. They don't ask the phone's resolver, so DNS can't
     * block them.
     */
    private val BYPASS_APPS = setOf(
        "org.torproject.torbrowser", "org.torproject.torbrowser_alpha",
        "org.torproject.android", "info.guardianproject.orfox",
        "com.psiphon3", "com.psiphon3.subscription",
        "org.getlantern.lantern",
        "com.opera.mini.native", "com.opera.mini.native.beta",
        "com.opera.browser", "com.opera.browser.beta", "com.opera.gx",
        "com.aloha.browser",
        "com.cloudmosa.puffin", "com.cloudmosa.puffinFree", "com.cloudmosa.puffinTV",
        "com.tenta.android",
    )
}

/**
 * The screens in front right now, rebuilt from the system's resume and pause events.
 *
 * Remembered between looks: a page opened minutes ago and still open counts as much
 * as one opened this second. A split screen has two, and both are judged. Feeding
 * the same events twice, in order, ends in the same state.
 */
class VisibleScreens {
    data class Screen(val pkg: String, val cls: String)

    private val open = LinkedHashSet<Screen>()

    fun resumed(pkg: String, cls: String) { open.add(Screen(pkg, cls)) }
    fun paused(pkg: String, cls: String) { open.remove(Screen(pkg, cls)) }
    fun clear() = open.clear()
    fun all(): List<Screen> = open.toList()
}

/**
 * How often the guard may turn the screen off: a few times, then not for a while.
 *
 * Leaving the page normally works at the first lock. Where it doesn't, the phone must
 * stay usable: locking someone out of their own phone is worse than losing the guard.
 */
class LockBudget {
    private val times = ArrayDeque<Long>()

    fun allow(now: Long): Boolean {
        while (times.isNotEmpty() && now - times.first() > WINDOW_MS) times.removeFirst()
        if (times.size >= MAX) return false
        times.addLast(now)
        return true
    }

    companion object {
        const val MAX = 5
        const val WINDOW_MS = 5 * 60_000L
    }
}
