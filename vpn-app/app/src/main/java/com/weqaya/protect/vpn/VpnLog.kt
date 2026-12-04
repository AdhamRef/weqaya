package com.weqaya.protect.vpn

import android.util.Log
import com.weqaya.protect.BuildConfig

/**
 * One tag for the whole tunnel lifecycle.
 *
 * The failures this app has to diagnose happen on phones we don't own, minutes
 * after the user stopped looking — a ROM kill, a revoked consent, an
 * `establish()` that returned null on one vendor's build. Swallowing those with
 * `runCatching { }.getOrNull()` and no log left nothing to go on but "it stopped
 * working", which is how a bug like this survives for months.
 *
 * Warnings and errors ship in release on purpose: they carry no user data (never
 * a domain, never a query) and they're the only thing a bug report can attach.
 * Debug chatter is compiled out.
 */
internal object VpnLog {
    private const val TAG = "WeqayaVpn"

    fun d(message: String) {
        if (BuildConfig.DEBUG) Log.d(TAG, message)
    }

    fun i(message: String) = Log.i(TAG, message).let { }

    fun w(message: String, error: Throwable? = null) {
        Log.w(TAG, message, error)
    }

    fun e(message: String, error: Throwable? = null) {
        Log.e(TAG, message, error)
    }
}
