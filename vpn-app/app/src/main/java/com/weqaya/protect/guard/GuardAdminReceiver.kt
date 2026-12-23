package com.weqaya.protect.guard

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import com.weqaya.protect.R

/**
 * Device admin. Holds no policies — its only effect is the one we want: while
 * it is active, Android will not uninstall the app.
 *
 * Deactivating it is itself blocked by [GuardWatcher] while the commitment holds,
 * and [Guard.release] removes it once a request to stop is approved.
 */
class GuardAdminReceiver : DeviceAdminReceiver() {

    /** Shown by the system on the deactivation screen, if it's ever reached. */
    override fun onDisableRequested(context: Context, intent: Intent): CharSequence =
        context.getString(R.string.admin_disable_warning)
}
