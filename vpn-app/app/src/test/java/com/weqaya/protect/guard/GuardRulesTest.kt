package com.weqaya.protect.guard

import com.weqaya.protect.guard.Guard.SetupScreen
import com.weqaya.protect.guard.GuardRules.Verdict
import com.weqaya.protect.vpn.WeqayaVpnService
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.assertFalse
import org.junit.Test

/** Every known way out is answered, setup still works, and ordinary use is left alone. */
class GuardRulesTest {

    private val settings = "com.android.settings"
    private fun judge(pkg: String, cls: String, admin: Boolean = true, vararg allowed: SetupScreen) =
        GuardRules.judge(pkg, cls, admin) { it in allowed }

    @Test fun `ways out are answered`() {
        listOf(
            settings to "com.android.settings.applications.InstalledAppDetailsTop",
            settings to "com.android.settings.applications.InstalledAppDetails",
            "com.miui.securitycenter" to "com.miui.appmanager.ApplicationsDetailsActivity",
            settings to "com.android.settings.Settings\$DeviceAdminSettingsActivity",
            settings to "com.android.settings.Settings\$UsageAccessSettingsActivity",
            settings to "com.android.settings.Settings\$AppDrawOverlaySettingsActivity",
            settings to "com.android.settings.Settings\$VpnSettingsActivity",
            settings to "com.android.settings.Settings\$UserSettingsActivity",
            settings to "com.android.settings.privatespace.PrivateSpaceSetupActivity",
            "com.android.vpndialogs" to "com.android.vpndialogs.ManageDialog",
            "com.android.vpndialogs" to "com.android.vpndialogs.ConfirmDialog",
        ).forEach { (pkg, cls) -> assertEquals(cls, Verdict.Block, judge(pkg, cls)) }
        assertEquals(Verdict.LockScreen, judge(settings, "com.android.settings.applications.specialaccess.deviceadmin.DeviceAdminAdd"))
        assertEquals(Verdict.Bypass, judge("org.torproject.torbrowser", "org.mozilla.fenix.HomeActivity"))
        assertEquals(Verdict.Bypass, judge("com.cloudmosa.puffinFree", "x.Main"))
    }

    @Test fun `each setup step opens its own page and no other`() {
        val pages = mapOf(
            SetupScreen.AppInfo to (settings to "InstalledAppDetailsTop"),
            SetupScreen.Guard to (settings to "Settings\$UsageAccessSettingsActivity"),
            SetupScreen.Vpn to (settings to "Settings\$VpnSettingsActivity"),
            SetupScreen.VpnConsent to ("com.android.vpndialogs" to "ConfirmDialog"),
            SetupScreen.Admin to (settings to "DeviceAdminAdd"),
        )
        for (allowed in SetupScreen.entries) for ((page, id) in pages) {
            val verdict = judge(id.first, id.second, true, allowed)
            assertEquals("$allowed opens $page", allowed == page, verdict == Verdict.None)
        }
        // Disconnect is never part of setup.
        assertEquals(Verdict.Block, judge("com.android.vpndialogs", "ManageDialog", true, *SetupScreen.entries.toTypedArray()))
    }

    @Test fun `turning the admin on is not mistaken for turning it off`() {
        assertEquals(Verdict.None, judge(settings, "DeviceAdminAdd", admin = false))
        assertEquals(Verdict.None, judge(settings, "Settings\$DeviceAdminSettingsActivity", admin = false))
    }

    @Test fun `ordinary use is left alone`() {
        listOf(
            settings to "com.android.settings.Settings",
            settings to "com.android.settings.SubSettings",
            settings to "com.android.settings.Settings\$WifiSettingsActivity",
            "com.android.chrome" to "com.google.android.apps.chrome.Main",
            "com.google.android.packageinstaller" to "com.android.packageinstaller.UninstallerActivity",
            "com.google.android.dialer" to "com.android.incallui.InCallActivity",
        ).forEach { (pkg, cls) -> assertEquals(cls, Verdict.None, judge(pkg, cls)) }
    }

    @Test fun `a page stays known until it closes`() {
        val screens = VisibleScreens()
        screens.resumed(settings, "Vpn")
        screens.resumed("chat", "Main") // the other half of a split screen
        assertEquals(2, screens.all().size)
        repeat(2) { // late events are read twice
            screens.resumed(settings, "Vpn")
            screens.paused(settings, "Vpn")
        }
        assertEquals(listOf("chat"), screens.all().map { it.pkg })
    }

    @Test fun `the screen can never be locked forever`() {
        val budget = LockBudget()
        val granted = (0..100).count { budget.allow(it * 2_000L) }
        assertEquals(LockBudget.MAX, granted)
        assertTrue(budget.allow(200_000L + LockBudget.WINDOW_MS))
    }

    @Test fun `recovery backs off but never gives up`() {
        val waits = (0..200).map(WeqayaVpnService::recoverDelay)
        assertEquals(1_500L, waits.first())
        assertTrue(waits.zipWithNext().all { (a, b) -> b >= a })
        assertEquals(60_000L, waits.last())
    }

    @Test fun `the guard is offered only where its switches turn on`() {
        fun offered(on: Boolean = false, wasOn: Boolean = false, greyed: Boolean = false, reported: Boolean = false) =
            GuardRules.offered(possible = true, on, wasOn, greyed, reported)
        assertTrue(offered())
        assertFalse(offered(greyed = true))
        assertTrue(offered(greyed = true, wasOn = true)) // it worked before
        assertFalse(offered(reported = true, wasOn = true)) // but no longer, they say
        assertTrue(offered(on = true, greyed = true, reported = true))
        assertFalse(GuardRules.offered(possible = false, on = true, wasOn = true, greyed = false, reportedGrey = false))
    }
}
