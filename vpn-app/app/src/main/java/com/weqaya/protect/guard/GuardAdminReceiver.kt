package com.weqaya.protect.guard

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import com.weqaya.protect.R
import com.weqaya.protect.vpn.Notifications
import dagger.hilt.android.AndroidEntryPoint
import javax.inject.Inject

/**
 * Device admin: while it is active, Android will not uninstall the app. Its one
 * policy lets the guard turn the screen off. Website build only.
 *
 * Deactivating it is blocked by [GuardWatcher] where the guard runs, and interrupted by
 * [Guard.onDisableRequested] everywhere. [Guard.release] removes it once a request to
 * stop is approved.
 */
@AndroidEntryPoint
class GuardAdminReceiver : DeviceAdminReceiver() {

    @Inject lateinit var guard: Guard
    @Inject lateinit var notifications: Notifications

    /** "Deactivate" was tapped. The text is shown by the system before it goes ahead. */
    override fun onDisableRequested(context: Context, intent: Intent): CharSequence {
        guard.onDisableRequested()
        return context.getString(R.string.admin_disable_warning)
    }

    /** Off without our release: say so at once. The next heartbeat tells the dashboard. */
    override fun onDisabled(context: Context, intent: Intent) {
        if (guard.locked) notifications.adminOff()
    }
}
