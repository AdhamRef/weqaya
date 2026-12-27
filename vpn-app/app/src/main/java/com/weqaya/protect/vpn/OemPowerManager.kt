package com.weqaya.protect.vpn

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import com.weqaya.protect.util.openFirst
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The vendor problem, in one place.
 *
 * Stock Android keeps a foreground service alive. Several of the ROMs this app
 * exists for do not: EMUI, MIUI, ColorOS, FuntouchOS and One UI each ship their
 * own "app killer" on top of the platform's, each with its own allowlist buried
 * in its own settings Activity, and none of them can be flipped programmatically.
 * The user has to do it, so the most we can do is take them to the exact screen.
 *
 * Two distinct things are being asked for here, and they are often confused:
 *
 *  1. **The platform's battery-optimisation exemption** (`REQUEST_IGNORE_...`).
 *     This is standard Android and — critically — it is also what buys us the
 *     right to start a foreground service from the background on Android 12+.
 *     Without it, the watchdog's restart attempt throws
 *     `ForegroundServiceStartNotAllowedException`. It is not a nice-to-have; it
 *     is load-bearing for recovery.
 *
 *  2. **The vendor's own autostart / protected-apps list.** Entirely
 *     non-standard, invisible to the platform APIs, and the actual reason a
 *     Huawei phone kills a running VPN.
 *
 * Screens are tried in order, a miss caught ([openFirst]), rather than
 * probed with `resolveActivity`: on Android 11+ package visibility hides other
 * apps' components unless we declare QUERY_ALL_PACKAGES, and this app will not
 * ask for that permission — an app that wants a parent's trust shouldn't be able
 * to enumerate everything they've installed. Catching the miss costs nothing.
 */
@Singleton
class OemPowerManager @Inject constructor(
    @ApplicationContext private val context: Context,
) {

    /** The vendors whose settings screens we know how to reach. */
    enum class Vendor(val label: String) {
        HUAWEI("Huawei"),
        XIAOMI("Xiaomi"),
        OPPO("Oppo"),
        VIVO("Vivo"),
        SAMSUNG("Samsung"),
        TRANSSION("Infinix"),
        ONEPLUS("OnePlus"),
        MEIZU("Meizu"),
        ASUS("Asus"),
        /** No known screen — the generic app-info page is the best we can offer. */
        OTHER(""),
    }

    val vendor: Vendor by lazy { vendorOf(Build.MANUFACTURER, Build.BRAND) }

    /** Whether this phone has a vendor killer worth walking the user to. */
    val needsAutoStartHelp: Boolean get() = vendor != Vendor.OTHER

    /**
     * True when the platform has stopped restricting us. Also the flag that
     * decides whether a background foreground-service start can succeed on 12+.
     */
    fun isIgnoringBatteryOptimizations(): Boolean {
        val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return false
        return runCatching { pm.isIgnoringBatteryOptimizations(context.packageName) }
            .getOrDefault(false)
    }

    /**
     * The platform exemption dialog. Must be launched from an Activity context —
     * a task-flagged Activity start from the app context lands the user outside
     * our task on several ROMs and looks like the app closing, which is the exact
     * impression we're trying to avoid.
     *
     * @return false if the ROM ships no such Activity, so the caller can fall
     *   back rather than assume it worked.
     */
    fun requestIgnoreBatteryOptimizations(activity: Context): Boolean {
        if (isIgnoringBatteryOptimizations()) return true

        @Suppress("BatteryLife")
        val intent = Intent(
            Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
            Uri.parse("package:${context.packageName}"),
        )
        // The list of all apps, where the dialog is missing.
        return activity.openFirst(intent, Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) ||
            openAppDetails(activity)
    }

    /**
     * Open this vendor's autostart / protected-apps screen, falling back through
     * its known aliases and finally to the app's own settings page — from which
     * every ROM's battery controls are at most one tap away.
     */
    fun openAutoStartSettings(activity: Context): Boolean {
        if (activity.openFirst(*autoStartScreens(vendor).toTypedArray())) return true
        VpnLog.w("no vendor autostart screen matched for ${Build.MANUFACTURER}")
        return openAppDetails(activity)
    }

    /**
     * Candidate screens per vendor, most-current build first.
     *
     * These are the screens the ROM's own battery UI links to. They are renamed
     * between OS versions with no notice and no compatibility guarantee, which is
     * why every vendor gets a list rather than one name, and why the generic
     * fallback below always exists.
     */
    internal fun autoStartScreens(vendor: Vendor): List<Intent> = when (vendor) {
        Vendor.HUAWEI -> listOf(
            // EMUI 9+ / HarmonyOS — "App launch" (manual launch management).
            screen("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"),
            // Honor on its own since 2021: the same page under its own name.
            screen("com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"),
            // EMUI 8 — "Protected apps".
            screen("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"),
            // EMUI 5/6 — "Startup manager".
            screen("com.huawei.systemmanager", "com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity"),
            screen("com.huawei.systemmanager", "com.huawei.systemmanager.power.ui.HwPowerManagerActivity"),
        )
        Vendor.XIAOMI -> listOf(
            // MIUI and HyperOS — "Autostart".
            screen("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"),
            // MIUI — per-app battery saver ("No restrictions").
            screen("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity"),
        )
        Vendor.OPPO -> colorOs
        Vendor.VIVO -> listOf(
            screen("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"),
            screen("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"),
            screen("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"),
            screen("com.iqoo.secure", "com.iqoo.secure.safeguard.PurviewTabActivity"),
        )
        Vendor.SAMSUNG -> listOf(
            // One UI — Device care → Battery, where "Sleeping apps" lives.
            screen("com.samsung.android.lool", "com.samsung.android.sm.battery.ui.BatteryActivity"),
            screen("com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"),
            screen("com.samsung.android.sm", "com.samsung.android.sm.ui.battery.BatteryActivity"),
        )
        Vendor.TRANSSION -> listOf(
            // Transsion's manager is renamed per generation; both spellings ship.
            screen("com.transsion.phonemaster", "com.cyin.himgr.autostart.AutoStartActivity"),
            screen("com.transsion.phonemanager", "com.itel.autobootmanager.activity.AutoBootMgrActivity"),
        )
        // OxygenOS 12+ is ColorOS underneath; before that OnePlus had a page of its own.
        Vendor.ONEPLUS -> listOf(
            screen("com.oneplus.security", "com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity"),
        ) + colorOs
        Vendor.MEIZU -> listOf(
            // An action, not an Activity's name.
            Intent("com.meizu.safe.security.SHOW_APPSEC")
                .addCategory(Intent.CATEGORY_DEFAULT)
                .putExtra("packageName", context.packageName),
        )
        Vendor.ASUS -> listOf(
            screen("com.asus.mobilemanager", "com.asus.mobilemanager.entry.FunctionActivity"),
            screen("com.asus.mobilemanager", "com.asus.mobilemanager.MainActivity"),
        )
        Vendor.OTHER -> emptyList()
    }

    /** Oppo and Realme, and OnePlus since OxygenOS 12. */
    private val colorOs get() = listOf(
        // ColorOS 12+ renamed its packages. Where these are closed to apps, App info opens instead.
        screen("com.oplus.battery", "com.oplus.startupapp.view.StartupAppListActivity"),
        screen("com.oplus.safecenter", "com.oplus.safecenter.startupapp.view.StartupAppListActivity"),
        screen("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"),
        screen("com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"),
        screen("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"),
        screen("com.coloros.oppoguardelf", "com.coloros.powermanager.fuelgaue.PowerUsageModelActivity"),
    )

    private fun screen(pkg: String, cls: String) = Intent().setComponent(ComponentName(pkg, cls))

    /** The always-present fallback: our own entry in the system app list. */
    private fun openAppDetails(activity: Context): Boolean = activity.openFirst(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}")),
        Intent(Settings.ACTION_SETTINGS),
    )

    companion object {
        /** From what the phone says it is. The brand matters: Redmi, Poco and Realme are brands, not makers. */
        fun vendorOf(manufacturer: String, brand: String): Vendor {
            val names = listOf(manufacturer.lowercase(), brand.lowercase())
            fun any(vararg known: String) = known.any { k -> names.any { k in it } }
            return when {
                // Honor shipped EMUI for years, and its own system kept the same page.
                any("huawei", "honor") -> Vendor.HUAWEI
                any("xiaomi", "redmi", "poco", "blackshark") -> Vendor.XIAOMI
                any("oneplus") -> Vendor.ONEPLUS
                any("oppo", "realme") -> Vendor.OPPO
                any("vivo", "iqoo") -> Vendor.VIVO
                any("samsung") -> Vendor.SAMSUNG
                // Transsion: the Infinix/Tecno/itel family this app was written for.
                any("infinix", "tecno", "itel", "transsion") -> Vendor.TRANSSION
                any("meizu") -> Vendor.MEIZU
                any("asus") -> Vendor.ASUS
                else -> Vendor.OTHER
            }
        }
    }
}
