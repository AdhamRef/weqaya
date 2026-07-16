package com.weqaya.protect.util

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import com.weqaya.protect.R
import java.util.concurrent.TimeUnit

/**
 * Human durations and timestamps, in Arabic.
 *
 * Deliberately coarse. "متصل منذ ٣ ساعات" is what a parent wants to know;
 * seconds would imply a precision that a heartbeat-based status doesn't have,
 * and would recompose the screen every second to say nothing new.
 */
@Composable
fun formatDuration(millis: Long): String {
    val safe = millis.coerceAtLeast(0)
    val hours = TimeUnit.MILLISECONDS.toHours(safe)
    val minutes = TimeUnit.MILLISECONDS.toMinutes(safe) % 60
    return if (hours > 0) {
        stringResource(R.string.dash_duration_hm, hours.toInt(), minutes.toInt())
    } else {
        stringResource(R.string.dash_duration_m, minutes.toInt())
    }
}

@Composable
fun formatLastSync(at: Long?): String {
    if (at == null) return stringResource(R.string.dash_never)

    val elapsed = (System.currentTimeMillis() - at).coerceAtLeast(0)
    val minutes = TimeUnit.MILLISECONDS.toMinutes(elapsed)
    val hours = TimeUnit.MILLISECONDS.toHours(elapsed)

    return when {
        minutes < 1 -> stringResource(R.string.dash_just_now)
        hours < 1 -> stringResource(R.string.dash_minutes_ago, minutes.toInt())
        else -> stringResource(R.string.dash_hours_ago, hours.toInt())
    }
}

/**
 * Run [block] every time the screen comes back to the foreground.
 *
 * `LaunchedEffect(Unit)` fires once per composition and would miss the case that
 * matters most here: the user leaving for system settings, changing something,
 * and returning. The observer is removed on dispose, and [rememberUpdatedState]
 * keeps a long-lived observer from capturing a stale lambda.
 */
@Composable
fun rememberOnResume(block: () -> Unit) {
    val current by rememberUpdatedState(block)
    val owner = LocalLifecycleOwner.current

    DisposableEffect(owner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) current()
        }
        owner.lifecycle.addObserver(observer)
        onDispose { owner.lifecycle.removeObserver(observer) }
    }
}
