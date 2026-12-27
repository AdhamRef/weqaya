package com.weqaya.protect.util

import android.app.Activity
import android.content.Context
import android.content.Intent
import com.weqaya.protect.vpn.VpnLog

/**
 * Open the first of [intents] this phone has. Makers rename, hide and lock their settings
 * pages, so a missing one is expected, never a crash.
 *
 * @return false when none opened, so the caller can say so instead of doing nothing.
 */
fun Context.openFirst(vararg intents: Intent): Boolean = intents.any { intent ->
    // From an Activity the page opens inside our task, so Back returns to us.
    if (this !is Activity) intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    runCatching { startActivity(intent) }
        .onFailure { VpnLog.d("could not open ${intent.component ?: intent.action}: ${it.javaClass.simpleName}") }
        .isSuccess
}
