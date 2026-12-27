package com.weqaya.protect.vpn

import android.app.Application
import android.content.Intent
import android.provider.Settings
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.util.openFirst
import com.weqaya.protect.vpn.OemPowerManager.Vendor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowBuild

/** Whatever the phone, the guide's button opens a page, or says that it couldn't. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [24, 30, 35], application = Application::class)
class OemPowerManagerTest {
    private val app: Application = ApplicationProvider.getApplicationContext()

    @Test fun `phones as they name themselves`() {
        mapOf(
            ("HUAWEI" to "HUAWEI") to Vendor.HUAWEI,
            ("HONOR" to "HONOR") to Vendor.HUAWEI,
            ("Xiaomi" to "Redmi") to Vendor.XIAOMI,
            ("Xiaomi" to "POCO") to Vendor.XIAOMI,
            ("OPPO" to "OPPO") to Vendor.OPPO,
            ("realme" to "realme") to Vendor.OPPO,
            ("OnePlus" to "OnePlus") to Vendor.ONEPLUS,
            ("vivo" to "vivo") to Vendor.VIVO,
            ("samsung" to "samsung") to Vendor.SAMSUNG,
            ("INFINIX MOBILITY LIMITED" to "Infinix") to Vendor.TRANSSION,
            ("TECNO MOBILE LIMITED" to "TECNO") to Vendor.TRANSSION,
            ("ITEL MOBILE LIMITED" to "itel") to Vendor.TRANSSION,
            ("Meizu" to "Meizu") to Vendor.MEIZU,
            ("asus" to "asus") to Vendor.ASUS,
            ("Google" to "google") to Vendor.OTHER,
            ("motorola" to "motorola") to Vendor.OTHER,
            ("HMD Global" to "Nokia") to Vendor.OTHER,
        ).forEach { (phone, vendor) -> assertEquals("$phone", vendor, OemPowerManager.vendorOf(phone.first, phone.second)) }
    }

    @Test fun `a maker's page is opened when the phone has it`() {
        ShadowBuild.setManufacturer("realme")
        shadowOf(app).checkActivities(true)
        val old = OemPowerManager(app).autoStartScreens(Vendor.OPPO)[3]
        shadowOf(app.packageManager).addActivityIfNotPresent(old.component!!)
        assertTrue(OemPowerManager(app).openAutoStartSettings(app))
        assertEquals(old.component, shadowOf(app).nextStartedActivity.component)
    }

    @Test fun `without the maker's page, our own page in Settings opens`() {
        Vendor.entries.filter { it != Vendor.OTHER }.forEach { vendor ->
            assertTrue("$vendor", OemPowerManager(app).autoStartScreens(vendor).isNotEmpty())
        }
        shadowOf(app).checkActivities(true)
        val details = Intent(Settings.ACTION_SETTINGS)
        val page = android.content.ComponentName("com.android.settings", "com.android.settings.Settings")
        shadowOf(app.packageManager).addActivityIfNotPresent(page)
        shadowOf(app.packageManager).addIntentFilterForActivity(page, android.content.IntentFilter(details.action).apply { addCategory(Intent.CATEGORY_DEFAULT) })
        assertTrue(OemPowerManager(app).openAutoStartSettings(app))
        assertEquals(details.action, shadowOf(app).nextStartedActivity.action)
    }

    @Test fun `nothing to open is said, not swallowed`() {
        shadowOf(app).checkActivities(true)
        assertFalse(app.openFirst(Intent(Settings.ACTION_VPN_SETTINGS), Intent(Settings.ACTION_SETTINGS)))
    }
}
