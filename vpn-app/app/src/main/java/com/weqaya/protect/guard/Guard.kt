package com.weqaya.protect.guard

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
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
 *  2. **The guard** ([GuardService], an accessibility service) — watches for the
 *     system screens that would end protection (app info / force stop, the
 *     uninstall dialog, VPN disconnect, admin deactivation, disabling the guard
 *     itself, changing Private DNS) and sends the user home instead.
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

    @Volatile private var allowUntil = 0L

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
    fun allowSetupScreens() {
        allowUntil = System.currentTimeMillis() + SETUP_ALLOWANCE_MS
    }

    fun setupAllowed(): Boolean = System.currentTimeMillis() < allowUntil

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

    /* ── The guard (accessibility) ─────────────────── */

    fun isGuardEnabled(): Boolean {
        val enabled = Settings.Secure.getString(
            context.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
        ) ?: return false
        val ours = ComponentName(context, GuardService::class.java)
        return enabled.split(':').any {
            ComponentName.unflattenFromString(it) == ours
        }
    }

    /** Bring the app forward so protection can be switched back on. */
    fun reopenApp() {
        runCatching {
            context.startActivity(
                Intent(context, MainActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    .putExtra(EXTRA_AUTO_ENABLE, true),
            )
        }.onFailure { VpnLog.w("could not reopen the app", it) }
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
