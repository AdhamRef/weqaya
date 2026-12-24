package com.weqaya.protect.guard

import android.app.ActivityManager
import android.app.AppOpsManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Process
import android.os.SystemClock
import android.provider.Settings
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.MainActivity
import com.weqaya.protect.R
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Tamper resistance, in one place.
 *
 * Three layers, all standard Android mechanisms the user switches on themselves:
 *
 *  1. **Device admin** ([GuardAdminReceiver]) — while active, Android refuses to
 *     uninstall the app until the admin is deactivated first.
 *  2. **The guard** ([GuardWatcher]: usage access + display over apps) — leaves the
 *     system screens that would end protection: App info, deactivating the device
 *     admin, the guard's own permission pages, and the VPN page ([GuardRules]).
 *     Only on phones that let it be switched on directly ([guardOffered]).
 *  3. **Private DNS** — pointing the phone's own setting at the profile means
 *     filtering continues even if the app is somehow removed.
 *
 * The only sanctioned way out is a request a person on our side approves
 * ([RequestCenter]). Then [release] lifts the lock and, if that was agreed too, the
 * device admin, so the app can be removed normally.
 *
 * Layers 1 and 2 exist only in the website build ([BuildConfig.HARD_LOCK]). Google
 * Play forbids using device admin to block uninstalling, with no exception for adults
 * who ask for it, so the Play build ships without them (see PLAY_STORE.md).
 */
@Singleton
class Guard @Inject constructor(
    @ApplicationContext private val context: Context,
    private val store: WeqayaStore,
    private val overlay: GuardOverlay,
) {
    companion object {
        /** How long the app's own setup shortcuts may open guarded screens, at most. */
        private const val SETUP_ALLOWANCE_MS = 2L * 60 * 1000

        /** The system reports a closed page a moment late. */
        private const val SETUP_GRACE_MS = 2_000L

        const val EXTRA_AUTO_ENABLE = "weqaya.auto_enable"
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    /** Cached for the accessibility callback, which must never block on disk. */
    @Volatile var locked: Boolean = true
        private set

    /** The active profile's resolver name, cached for Private DNS detection. */
    @Volatile var hostname: String? = null
        private set

    /**
     * Which guarded screens the app's own setup may open, and until when.
     * Scoped per screen: a setup button for one step must never open a window
     * onto another (e.g. the battery step must not unlock the VPN page).
     */
    enum class SetupScreen { Guard, AppInfo, Admin, Vpn, VpnConsent }

    private val allowUntil = java.util.concurrent.ConcurrentHashMap<SetupScreen, Long>()

    /** Set when the app was reopened because protection was switched off. */
    val autoEnableRequest = MutableStateFlow(false)

    init {
        scope.launch { store.locked.collect { locked = it } }
        scope.launch { store.selectedProfile.collect { hostname = it?.dnsHostname } }
    }

    /* ── Setup allowance ───────────────────────────── */

    /**
     * Let the app's own setup buttons open a guarded settings screen briefly.
     * Only granted for a step that isn't done yet, so it can't be used to undo
     * one that is.
     */
    fun allowSetupScreens(screen: SetupScreen) {
        // Not the wall clock: moving the date back would stretch it.
        allowUntil[screen] = SystemClock.elapsedRealtime() + SETUP_ALLOWANCE_MS
    }

    fun setupAllowed(screen: SetupScreen): Boolean =
        SystemClock.elapsedRealtime() < (allowUntil[screen] ?: 0L)

    fun anySetupAllowed(): Boolean = SetupScreen.entries.any(::setupAllowed)

    /** That page has done its job. */
    fun endSetup(screen: SetupScreen) {
        val end = SystemClock.elapsedRealtime() + SETUP_GRACE_MS
        allowUntil.computeIfPresent(screen) { _, until -> minOf(until, end) }
    }

    /** Our own screen is in front: no reminders over it. */
    @Volatile var appInFront = false
        private set

    /** Not over our own screens, a setup page they were sent to, or a phone call. */
    fun mayInterrupt(): Boolean = !appInFront && !anySetupAllowed() &&
        context.getSystemService(AudioManager::class.java)?.mode == AudioManager.MODE_NORMAL

    /** Protection is back, so a card asking for it has nothing left to say. */
    fun hideCard() = overlay.hide()

    /** Back in the app: whatever Settings page was open for setup is closed again. */
    fun onAppResumed() {
        appInFront = true
        // The consent prompt can be asked for before this runs; it ends with its answer.
        SetupScreen.entries.filter { it != SetupScreen.VpnConsent }.forEach(::endSetup)
    }

    fun onAppPaused() {
        appInFront = false
    }

    /* ── Device admin ──────────────────────────────── */

    private val adminComponent = ComponentName(context, GuardAdminReceiver::class.java)

    private val dpm: DevicePolicyManager?
        get() = context.getSystemService(DevicePolicyManager::class.java)

    fun isAdminActive(): Boolean = runCatching { dpm?.isAdminActive(adminComponent) == true }.getOrDefault(false)

    fun adminIntent(): Intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN)
        .putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, adminComponent)
        .putExtra(DevicePolicyManager.EXTRA_ADD_EXPLANATION, context.getString(R.string.admin_explanation))

    private fun removeAdmin() {
        runCatching { dpm?.removeActiveAdmin(adminComponent) }
            .onFailure { VpnLog.e("could not remove device admin", it) }
    }

    /**
     * Turn the screen off, as the power button does. Only for the device-admin page
     * ([GuardRules.Verdict.LockScreen], [onDisableRequested]).
     */
    fun lockScreen() {
        runCatching { dpm?.lockNow() }.onFailure { VpnLog.w("could not turn the screen off", it) }
    }

    private val disableLocks = LockBudget()

    /**
     * "Deactivate" was tapped on the admin page. Turn the screen off, so a weak moment gets
     * a pause. Needs none of the guard's permissions, so it holds on every phone.
     */
    fun onDisableRequested() {
        if (locked && disableLocks.allow(SystemClock.elapsedRealtime())) lockScreen()
    }

    /* ── The guard (usage access + display over apps) ── */

    fun hasUsageAccess(): Boolean = runCatching {
        val ops = context.getSystemService(AppOpsManager::class.java) ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
        } else {
            @Suppress("DEPRECATION")
            ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
        }
        mode == AppOpsManager.MODE_ALLOWED
    }.getOrDefault(false)

    fun canDrawOverlays(): Boolean = Settings.canDrawOverlays(context)

    /** Android 10+ on low-memory ("Go") phones has no "display over other apps" at all. */
    private val guardPossible: Boolean by lazy {
        Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || canDrawOverlays() ||
            context.getSystemService(ActivityManager::class.java)?.isLowRamDevice != true
    }

    fun isGuardEnabled(): Boolean = hasUsageAccess() && canDrawOverlays()

    /**
     * Android 15+ greys out the guard's switches for an app installed from a file, until
     * the person unlocks "restricted settings" in App info.
     *
     * We never ask for that: the page also holds Uninstall and Force stop, and the unlock
     * lowers the phone's own defences. Where the switches would be grey, the guard is
     * simply not part of the setup ([guardOffered]).
     */
    private val installedFromFile: Boolean by lazy {
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && runCatching {
            context.packageManager.getInstallSourceInfo(context.packageName).packageSource in
                setOf(PackageInstaller.PACKAGE_SOURCE_LOCAL_FILE, PackageInstaller.PACKAGE_SOURCE_DOWNLOADED_FILE)
        }.getOrDefault(false)
    }

    /** Whether the guard belongs in this phone's setup: only if its switches will really turn on. */
    suspend fun guardOffered(): Boolean = GuardRules.offered(
        possible = guardPossible,
        on = isGuardEnabled(),
        // Its switches have been shown to work here.
        wasOn = store.guardArmed.first(),
        greyed = Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM && installedFromFile,
        reportedGrey = store.guardGrey.first(),
    )

    fun usageAccessIntent(): Intent =
        // The package Uri jumps straight to our row on Android 10+; older
        // releases ignore it and show the list.
        Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) data = Uri.parse("package:${context.packageName}")
        }

    fun overlayIntent(): Intent =
        Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))

    fun appInfoIntent(): Intent =
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))

    /** The settings page for whichever guard permission is still missing. */
    fun guardIntent(): Intent = if (!hasUsageAccess()) usageAccessIntent() else overlayIntent()

    /**
     * Protection was switched off while committed. Android no longer lets an app
     * open itself from the background, so this shows the guard's card, whose
     * button opens the app and turns protection back on.
     */
    fun reopenApp() {
        // The Play build says it with the "protection stopped" notification alone.
        if (!BuildConfig.HARD_LOCK || !locked || !mayInterrupt()) return
        if (canDrawOverlays()) {
            overlay.showReenable()
        } else {
            // Without the overlay this only works on older releases; the
            // "protection stopped" notification is the fallback.
            runCatching {
                context.startActivity(
                    Intent(context, MainActivity::class.java)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                        .putExtra(EXTRA_AUTO_ENABLE, true),
                )
            }.onFailure { VpnLog.w("could not reopen the app", it) }
        }
    }

    /* ── Leaving: the only way out ─────────────────── */

    /**
     * Lift the commitment. Only [RequestCenter] calls this, with an approved request
     * in hand; it stops the tunnel itself.
     *
     * @param allowUninstall also drop the device admin, so the app can be removed.
     */
    suspend fun release(allowUninstall: Boolean) {
        store.setLocked(false)
        locked = false
        overlay.hide()
        if (allowUninstall) removeAdmin()
    }

    /** Commit again. Takes effect at once; leaving again needs a new request. */
    suspend fun relock() {
        store.setLocked(true)
        locked = true
    }
}
