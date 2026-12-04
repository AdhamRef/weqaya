package com.weqaya.protect.vpn

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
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
 * Component names are tried in order and launched inside a try/catch rather than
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

    val vendor: Vendor by lazy {
        val make = Build.MANUFACTURER.lowercase()
        val brand = Build.BRAND.lowercase()
        when {
            // Honor shipped EMUI for years and still uses Huawei's manager on
            // most builds in this market.
            make.contains("huawei") || brand.contains("huawei") || brand.contains("honor") ->
                Vendor.HUAWEI
            make.contains("xiaomi") || brand.contains("redmi") || brand.contains("poco") ->
                Vendor.XIAOMI
            // Realme and OnePlus both run ColorOS now, but OnePlus kept its own
            // chain-launch Activity on older builds, so it stays separate.
            make.contains("oppo") || brand.contains("realme") -> Vendor.OPPO
            make.contains("vivo") || brand.contains("iqoo") -> Vendor.VIVO
            make.contains("samsung") -> Vendor.SAMSUNG
            // Transsion: the Infinix/Tecno/itel family this app was written for.
            make.contains("infinix") || make.contains("tecno") || make.contains("itel") ||
                brand.contains("infinix") || brand.contains("tecno") -> Vendor.TRANSSION
            make.contains("oneplus") -> Vendor.ONEPLUS
            make.contains("meizu") -> Vendor.MEIZU
            make.contains("asus") -> Vendor.ASUS
            else -> Vendor.OTHER
        }
    }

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
        return launch(activity, intent) || openAppDetails(activity)
    }

    /**
     * Open this vendor's autostart / protected-apps screen, falling back through
     * its known aliases and finally to the app's own settings page — from which
     * every ROM's battery controls are at most one tap away.
     */
    fun openAutoStartSettings(activity: Context): Boolean {
        for (component in autoStartComponents()) {
            val intent = Intent().setComponent(component)
            if (launch(activity, intent)) {
                VpnLog.i("opened vendor autostart screen: $component")
                return true
            }
        }
        VpnLog.w("no vendor autostart screen matched for ${Build.MANUFACTURER}")
        return openAppDetails(activity)
    }

    /**
     * Candidate Activities per vendor, most-current build first.
     *
     * These are the screens the ROM's own battery UI links to. They are renamed
     * between OS versions with no notice and no compatibility guarantee, which is
     * why every vendor gets a list rather than one name, and why the generic
     * fallback below always exists.
     */
    private fun autoStartComponents(): List<ComponentName> = when (vendor) {
        Vendor.HUAWEI -> listOf(
            // EMUI 9+ / HarmonyOS — "App launch" (manual launch management).
            component("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"),
            // EMUI 8 — "Protected apps".
            component("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"),
            // EMUI 5/6 — "Startup manager".
            component("com.huawei.systemmanager", "com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity"),
            component("com.huawei.systemmanager", "com.huawei.systemmanager.power.ui.HwPowerManagerActivity"),
        )
        Vendor.XIAOMI -> listOf(
            // MIUI — "Autostart".
            component("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"),
            // MIUI — per-app battery saver ("No restrictions").
            component("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity"),
        )
        Vendor.OPPO -> listOf(
            component("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"),
            component("com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"),
            component("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"),
            component("com.coloros.oppoguardelf", "com.coloros.powermanager.fuelgaue.PowerUsageModelActivity"),
        )
        Vendor.VIVO -> listOf(
            component("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"),
            component("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"),
            component("com.iqoo.secure", "com.iqoo.secure.safeguard.PurviewTabActivity"),
        )
        Vendor.SAMSUNG -> listOf(
            // One UI — Device care → Battery, where "Sleeping apps" lives.
            component("com.samsung.android.lool", "com.samsung.android.sm.battery.ui.BatteryActivity"),
            component("com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"),
            component("com.samsung.android.sm", "com.samsung.android.sm.ui.battery.BatteryActivity"),
        )
        Vendor.TRANSSION -> listOf(
            // Transsion's manager is renamed per generation; both spellings ship.
            component("com.transsion.phonemaster", "com.cyin.himgr.autostart.AutoStartActivity"),
            component("com.transsion.phonemanager", "com.itel.autobootmanager.activity.AutoBootMgrActivity"),
        )
        Vendor.ONEPLUS -> listOf(
            component("com.oneplus.security", "com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity"),
        )
        Vendor.MEIZU -> listOf(
            component("com.meizu.safe", "com.meizu.safe.security.SHOW_APPSEC"),
        )
        Vendor.ASUS -> listOf(
            component("com.asus.mobilemanager", "com.asus.mobilemanager.entry.FunctionActivity"),
            component("com.asus.mobilemanager", "com.asus.mobilemanager.MainActivity"),
        )
        Vendor.OTHER -> emptyList()
    }

    private fun component(pkg: String, cls: String) = ComponentName(pkg, cls)

    /** The always-present fallback: our own entry in the system app list. */
    private fun openAppDetails(activity: Context): Boolean = launch(
        activity,
        Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.parse("package:${context.packageName}"),
        ),
    )

    /**
     * Start an Activity we do not own, treating "doesn't exist" as an expected
     * outcome rather than an error. `SecurityException` is caught too: several
     * ROMs export these screens to the system only, and on those an attempt
     * throws rather than resolving to nothing.
     */
    private fun launch(activity: Context, intent: Intent): Boolean = try {
        // Only add NEW_TASK when we weren't handed an Activity — from an Activity
        // the screen should open inside our task so Back returns to us.
        if (activity !is android.app.Activity) intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.startActivity(intent)
        true
    } catch (e: ActivityNotFoundException) {
        VpnLog.d("no activity for ${intent.component ?: intent.action}")
        false
    } catch (e: SecurityException) {
        VpnLog.w("not permitted to open ${intent.component ?: intent.action}", e)
        false
    } catch (e: Exception) {
        VpnLog.w("failed to open ${intent.component ?: intent.action}", e)
        false
    }
}
