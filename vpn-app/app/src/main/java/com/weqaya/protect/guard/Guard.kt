package com.weqaya.protect.guard

import android.app.AppOpsManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import com.weqaya.protect.MainActivity
import com.weqaya.protect.R
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.Flow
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
 *  2. **The guard** ([GuardWatcher]: usage access + display over apps) — covers the
 *     system screens that would end protection: deactivating the device admin,
 *     the guard's own permission pages, and the VPN page once Always-on is set.
 *     A Private DNS change is answered by switching back to the tunnel.
 *  3. **Private DNS** — pointing the phone's own setting at the profile means
 *     filtering continues even if the app is somehow removed.
 *
 * The only sanctioned way out is [requestRelease]: a waiting period measured on
 * the server's clock, so it can't be skipped by changing the phone's time. After
 * it, [finishRelease] lifts every layer and the app can be removed normally.
 */
@Singleton
class Guard @Inject constructor(
    @ApplicationContext private val context: Context,
    private val store: WeqayaStore,
    private val overlay: GuardOverlay,
) {
    companion object {
        /** How long a request to stop must wait. Long enough to outlast an urge. */
        const val COOLDOWN_MS = 72L * 60 * 60 * 1000

        /** How long the app's own setup shortcuts may open guarded screens. */
        private const val SETUP_ALLOWANCE_MS = 3L * 60 * 1000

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
    enum class SetupScreen { Guard, Admin, Vpn, VpnConsent }

    private val allowUntil = java.util.concurrent.ConcurrentHashMap<SetupScreen, Long>()

    /** Set when the app was reopened because protection was switched off. */
    val autoEnableRequest = MutableStateFlow(false)

    init {
        scope.launch { store.locked.collect { locked = it } }
        scope.launch { store.selectedProfile.collect { hostname = it?.dnsHostname } }
    }

    val releaseRequestedAt: Flow<Long?> = store.releaseRequestedAt

    /* ── Setup allowance ───────────────────────────── */

    /**
     * Let the app's own setup buttons open a guarded settings screen briefly.
     * Only granted for a step that isn't done yet, so it can't be used to undo
     * one that is.
     */
    fun allowSetupScreens(screen: SetupScreen) {
        allowUntil[screen] = System.currentTimeMillis() + SETUP_ALLOWANCE_MS
    }

    fun setupAllowed(screen: SetupScreen): Boolean =
        System.currentTimeMillis() < (allowUntil[screen] ?: 0L)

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

    fun isGuardEnabled(): Boolean = hasUsageAccess() && canDrawOverlays()

    /**
     * Android 13+ greys out sensitive switches ("controlled by restricted
     * setting") for apps installed from a file rather than a store, until the
     * user allows it from App info → ⋮ → "Allow restricted settings".
     *
     * Read from the app-op Settings itself consults. true = still blocked,
     * false = allowed (or never restricted), null = can't tell on this ROM.
     */
    fun restrictedSettingsBlocked(): Boolean? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return false
        return runCatching {
            val ops = context.getSystemService(AppOpsManager::class.java) ?: return null
            val mode = ops.unsafeCheckOpNoThrow(
                "android:access_restricted_settings",
                Process.myUid(),
                context.packageName,
            )
            mode != AppOpsManager.MODE_ALLOWED && mode != AppOpsManager.MODE_DEFAULT
        }.getOrNull()
    }

    /**
     * Set once the user has tried the usage-access switch. On Android 13 the
     * "Allow restricted settings" menu item only appears after that attempt,
     * so the guide sends them there first.
     */
    @Volatile var triedRestrictedSwitch = false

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

    sealed interface ReleaseResult {
        data object Done : ReleaseResult
        data object NoInternet : ReleaseResult
        data class TooEarly(val remainingMs: Long) : ReleaseResult
        data object NotRequested : ReleaseResult
    }

    /** Start the waiting period. Needs the server's clock, so needs internet. */
    suspend fun requestRelease(): Boolean {
        val now = ServerClock.now() ?: return false
        store.setReleaseRequestedAt(now)
        return true
    }

    suspend fun cancelRelease() = store.setReleaseRequestedAt(null)

    /**
     * Lift the commitment, if the waiting period has truly passed. Removes the
     * device admin so the app can be uninstalled; the caller stops the tunnel.
     */
    suspend fun finishRelease(): ReleaseResult {
        val requested = store.releaseRequestedAt.first() ?: return ReleaseResult.NotRequested
        val now = ServerClock.now() ?: return ReleaseResult.NoInternet
        val remaining = requested + COOLDOWN_MS - now
        if (remaining > 0) return ReleaseResult.TooEarly(remaining)
        store.setLocked(false)
        store.setReleaseRequestedAt(null)
        locked = false
        removeAdmin()
        return ReleaseResult.Done
    }

    /** Commit again. Takes effect at once; leaving again needs a new wait. */
    suspend fun relock() {
        store.setLocked(true)
        locked = true
    }
}
