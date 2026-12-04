package com.weqaya.protect.guard

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import com.weqaya.protect.R

/**
 * Device admin. Holds no policies — its only effect is the one we want: while
 * it is active, Android will not uninstall the app.
 *
 * Deactivating it is itself blocked by [GuardService] while the commitment holds,
 * and [Guard.finishRelease] removes it once the waiting period has passed.
 */
class GuardAdminReceiver : DeviceAdminReceiver() {

    /** Shown by the system on the deactivation screen, if it's ever reached. */
    override fun onDisableRequested(context: Context, intent: Intent): CharSequence =
        context.getString(R.string.admin_disable_warning)
}
