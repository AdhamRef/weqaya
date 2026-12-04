package com.weqaya.protect.vpn

import android.content.Context
import android.os.Build
import dagger.hilt.android.qualifiers.ApplicationContext
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Catches the app's dying words and keeps them.
 *
 * The failures that matter most in this product happen on phones we will never
 * hold: a Huawei that closes the app a second after protection comes up, a
 * vendor build that throws from a system call nobody else throws from. The user's
 * report is "it closed" — which is true, and useless. Logcat has the stack trace,
 * but reaching it means a cable, a laptop and adb, and the person affected is a
 * parent, not an engineer.
 *
 * So the trace is written to the app's own private storage on the way down, and
 * shown inside the app afterwards where it can be read out or screenshotted. One
 * small file turns "it closed" into a line number.
 *
 * Deliberately NOT a crash-reporting SDK. This app's whole claim is that it sends
 * nothing anywhere; bolting on a third party that uploads device data would trade
 * away more than it buys. The trace stays on the phone until the user chooses to
 * share it.
 */
@Singleton
class CrashRecorder @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val file: File get() = File(context.filesDir, FILE_NAME)

    private companion object {
        const val FILE_NAME = "last_crash.txt"
        /** A trace longer than this is a runaway recursion; the head is enough. */
        const val MAX_CHARS = 12_000
    }

    /**
     * Chain ourselves in front of the existing handler.
     *
     * The previous handler is always called afterwards: it is the one that shows
     * the ANR/crash dialog and, more importantly, actually ends the process.
     * Swallowing the exception here instead would leave a half-dead app running,
     * which is worse than crashing.
     */
    fun install() {
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, error ->
            // Everything in here must survive being run inside a process that is
            // already failing, so it is all guarded and none of it allocates much.
            runCatching { write(thread, error) }
            runCatching { VpnLog.e("fatal on ${thread.name}", error) }
            previous?.uncaughtException(thread, error)
        }
    }

    private fun write(thread: Thread, error: Throwable) {
        val trace = StringWriter().also { error.printStackTrace(PrintWriter(it)) }.toString()
        val report = buildString {
            appendLine("thread: ${thread.name}")
            appendLine("device: ${Build.MANUFACTURER} ${Build.MODEL}")
            appendLine("android: ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})")
            appendLine("build: ${Build.DISPLAY}")
            appendLine()
            append(trace.take(MAX_CHARS))
        }
        // Written synchronously, on the dying thread. A coroutine or an executor
        // would not be scheduled before the process ends.
        file.writeText(report)
    }

    /** The last recorded crash, or null when the app has never died badly. */
    fun lastCrash(): String? = runCatching {
        if (file.exists()) file.readText().ifBlank { null } else null
    }.getOrNull()

    fun clear() {
        runCatching { file.delete() }
    }
}
