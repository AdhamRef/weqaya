package com.weqaya.protect.guard

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.AndroidEntryPoint
import javax.inject.Inject

/**
 * The guard: keeps the screens that would end protection out of reach while
 * the commitment holds.
 *
 * It reads only the *system's* own screens (Settings, the package installer,
 * the launcher's uninstall prompt), never other apps' content, and keeps nothing
 * it reads. When one of those screens is about Weekaya and offers a way to stop
 * it, the guard goes home and shows [BlockActivity].
 *
 * Matching is by on-screen text, in Arabic and English, because vendors rename
 * every Settings screen; it errs towards blocking, since a blocked screen costs
 * a tap while a missed one costs the protection.
 */
@AndroidEntryPoint
class GuardService : AccessibilityService() {

    @Inject lateinit var guard: Guard
    @Inject lateinit var controller: ProtectionController

    private var lastBlock = 0L
    private val handler = Handler(Looper.getMainLooper())

    private val dnsObserver = object : ContentObserver(handler) {
        override fun onChange(selfChange: Boolean) {
            // The service re-checks whether the phone's own setting now covers
            // us, and switches between it and the tunnel.
            if (guard.locked) controller.start()
        }
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        VpnLog.i("guard connected")
        runCatching {
            val cr = contentResolver
            cr.registerContentObserver(Settings.Global.getUriFor("private_dns_mode"), false, dnsObserver)
            cr.registerContentObserver(Settings.Global.getUriFor("private_dns_specifier"), false, dnsObserver)
        }
        // A committed phone whose protection is down gets it back now.
        if (guard.locked && controller.state.value !is ProtectionState.On && controller.hasConsent()) {
            controller.start()
        }
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        event ?: return
        if (!guard.locked || guard.setupAllowed()) return
        val pkg = event.packageName?.toString() ?: return
        if (pkg == packageName || !isWatched(pkg)) return

        val now = SystemClock.uptimeMillis()
        if (now - lastBlock < 1_000) return

        val root = rootInActiveWindow ?: return
        val text = try {
            collectText(root)
        } catch (e: Exception) {
            return
        }

        if (shouldBlock(pkg, text)) {
            lastBlock = now
            VpnLog.i("guard: blocked a screen in $pkg")
            block()
        }
    }

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        runCatching { contentResolver.unregisterContentObserver(dnsObserver) }
        super.onDestroy()
    }

    /* ── Matching ──────────────────────────────────── */

    private fun isWatched(pkg: String): Boolean {
        val p = pkg.lowercase()
        return WATCHED.any { p.contains(it) }
    }

    private fun shouldBlock(pkg: String, text: String): Boolean {
        val p = pkg.lowercase()
        val mentionsUs = APP_NAMES.any { text.contains(it) }
        val guardLabel = getString(R.string.guard_service_label).lowercase()

        // The uninstall confirmation, from anywhere.
        if (mentionsUs && (p.contains("packageinstaller") || p.contains("uninstall"))) return true

        // The guard's own on/off page, or its row in the list.
        if (text.contains(guardLabel)) return true

        // Any screen about us that offers a way to stop us.
        if (mentionsUs && DANGER.any { text.contains(it) }) return true

        // The Private DNS dialog, while it holds the profile — changing it would
        // lift the protection that survives an uninstall.
        val host = guard.hostname?.lowercase()
        if (host != null && text.contains(host) &&
            OFF_WORDS.any { text.contains(it) } && AUTO_WORDS.any { text.contains(it) }
        ) return true

        return false
    }

    /** Every visible string on screen, lower-cased. Bounded: some screens are huge. */
    private fun collectText(root: AccessibilityNodeInfo): String {
        val out = StringBuilder()
        val stack = ArrayDeque<AccessibilityNodeInfo>()
        stack.addLast(root)
        var visited = 0
        while (stack.isNotEmpty() && visited < MAX_NODES) {
            val node = stack.removeLast()
            visited++
            node.text?.let { out.append(it).append('\n') }
            node.contentDescription?.let { out.append(it).append('\n') }
            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { stack.addLast(it) }
            }
        }
        return out.toString().lowercase()
    }

    private fun block() {
        performGlobalAction(GLOBAL_ACTION_BACK)
        performGlobalAction(GLOBAL_ACTION_HOME)
        runCatching {
            startActivity(
                Intent(this, BlockActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK),
            )
        }
    }

    private companion object {
        const val MAX_NODES = 600

        /**
         * System apps that host the screens worth guarding, across vendors.
         *
         * The launcher is deliberately NOT here: the home screen always shows our
         * icon, so a text match there could block the home screen itself — and
         * "back" leads home, which would be a trap. Uninstalling from the
         * launcher is already refused by the device admin, and otherwise lands
         * on the package installer, which is watched.
         */
        val WATCHED = listOf(
            "settings", "packageinstaller", "permissioncontroller", "securitycenter",
            "safecenter", "systemmanager", "phonemaster", "lool", "devicecare",
            "appmanager", "uninstall",
        )

        val APP_NAMES = listOf("weekaya", "weqaya", "وقاية")

        /**
         * Words that appear on the screens that stop us — app info, VPN details,
         * device admin, storage. Kept specific: generic words like "delete" would
         * also match long app lists that merely include our name.
         */
        val DANGER = listOf(
            // English
            "uninstall", "force stop", "clear data", "clear storage", "deactivate",
            "disconnect", "forget vpn", "device admin", "always-on",
            // Arabic
            "إلغاء التثبيت", "الغاء التثبيت", "إيقاف إجباري", "فرض الإيقاف", "إيقاف قسري",
            "فرض إيقاف", "مسح البيانات", "محو البيانات", "مسح التخزين", "مسح السعة",
            "إلغاء التنشيط", "إلغاء تنشيط", "إيقاف التنشيط", "قطع الاتصال", "مشرف الجهاز",
            "دائم التشغيل", "دائمة التشغيل",
            // French
            "désinstaller", "forcer l'arrêt", "désactiver",
        )

        val OFF_WORDS = listOf("off", "إيقاف", "غير مفعّل", "غير مفعل", "désactivé")
        val AUTO_WORDS = listOf("automatic", "تلقائي", "automatique")
    }
}
