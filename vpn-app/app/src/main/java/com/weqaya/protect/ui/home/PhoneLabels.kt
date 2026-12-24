package com.weqaya.protect.ui.home

import android.content.Context
import android.content.res.Resources
import android.text.TextUtils
import android.util.LayoutDirection
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf

/**
 * The buttons and pages our guides point at, by the name the phone gives them.
 *
 * Our words are always Arabic, but the phone may not be: telling someone to press
 * «سماح» when their button says "Allow" loses them. [keys] are the names Android's own
 * Settings app gives the text; [ar] and [en] are the same texts from Android's source,
 * for phones where they can't be read.
 */
enum class PhoneLabel(val ar: String, val en: String, vararg val keys: String) {
    Allow("سماح", "Allow", "allow"),
    Deny("رفض", "Deny", "deny"),
    Ok("حسنًا", "OK", "okay"),
    BatteryTitle("هل تريد السماح بتشغيل التطبيق في الخلفية دائمًا؟", "Let app always run in background?", "high_power_prompt_title"),

    AdminPage("مشرف الجهاز", "Device admin", "device_admin_add_title"),
    Activate("تفعيل تطبيق مشرف الجهاز هذا", "Activate this device admin app", "add_device_admin"),

    Vpn("شبكة VPN", "VPN", "vpn_settings_title"),
    AlwaysOn("شبكة VPN قيد التشغيل دائمًا", "Always-on VPN", "vpn_menu_lockdown"),
    Lockdown("حظر أي اتصالات بدون شبكة VPN", "Block connections without VPN", "vpn_require_connection"),

    Usage("الوصول إلى بيانات الاستخدام", "Usage access", "usage_access"),
    UsageSwitch("السماح بالوصول إلى بيانات الاستخدام", "Permit usage access", "permit_usage_access"),
    Overlay("إظهار فوق التطبيقات الأخرى", "Display over other apps", "draw_overlay"),
    OverlaySwitch("السماح بظهور التطبيق فوق التطبيقات الأخرى", "Allow display over other apps", "permit_draw_overlay"),

    Battery("البطارية", "Battery", "power_usage_summary_title"),
    Unrestricted("غير مقيَّد", "Unrestricted", "manager_battery_usage_unrestricted_title"),

    // The makers' own pages, which nothing lets us read.
    SamsungLimits("حدود الاستخدام في الخلفية", "Background usage limits"),
    SamsungNever("تطبيقات لا تنام أبدًا", "Never auto sleeping apps"),
    HuaweiLaunch("تشغيل التطبيقات", "App launch"),
    HuaweiManual("إدارة يدوية", "Manage manually"),
    HuaweiThree("تشغيل تلقائي · تشغيل ثانوي · تشغيل في الخلفية", "Auto-launch · Secondary launch · Run in background"),
    Autostart("التشغيل التلقائي", "Autostart"),
}

/** The phone's language, and its own words for [PhoneLabel]s. */
class PhoneLabels(
    /** Null when Settings can't be read: [PhoneLabel]'s own texts are used. */
    private val settings: Resources? = null,
    val arabic: Boolean = true,
    val rtl: Boolean = arabic,
) {
    private val known = HashMap<PhoneLabel, String>()

    operator fun get(label: PhoneLabel): String = known.getOrPut(label) {
        label.keys.firstNotNullOfOrNull(::read) ?: if (arabic) label.ar else label.en
    }

    private fun read(key: String): String? = runCatching {
        val id = settings?.getIdentifier(key, "string", SETTINGS) ?: return null
        // A maker may have reused the name for a sentence, or a template.
        if (id == 0) null else settings.getString(id).trim().takeIf { it.isNotEmpty() && it.length <= 60 && '%' !in it }
    }.getOrNull()

    companion object {
        private const val SETTINGS = "com.android.settings"

        /** From the system, not from [context]: this app always speaks Arabic, whatever the phone does. */
        fun of(context: Context): PhoneLabels {
            val phone = Resources.getSystem().configuration
            val locale = phone.locales[0]
            return PhoneLabels(
                settings = runCatching {
                    context.createPackageContext(SETTINGS, 0).createConfigurationContext(phone).resources
                }.getOrNull(),
                arabic = locale.language == "ar",
                rtl = TextUtils.getLayoutDirectionFromLocale(locale) == LayoutDirection.RTL,
            )
        }
    }
}

val LocalPhoneLabels = staticCompositionLocalOf { PhoneLabels() }

/** For a name inside an Arabic sentence: an English one must not reorder the words around it. */
fun isolated(name: String): String = "\u2068$name\u2069"

/** The name the phone itself uses. */
@Composable
@ReadOnlyComposable
fun phoneName(label: PhoneLabel): String = LocalPhoneLabels.current[label]
