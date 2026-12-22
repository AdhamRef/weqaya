package com.weqaya.protect.util

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.res.pluralStringResource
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
fun formatDuration(millis: Long): String = duration(millis, R.plurals.days, R.plurals.hours, R.plurals.minutes)

/**
 * "محمي منذ …": after a preposition two of something changes form (يومين, not
 * يومان), and once a day has passed the hours are noise.
 */
@Composable
fun formatSince(millis: Long): String =
    duration(millis, R.plurals.days_after, R.plurals.hours_after, R.plurals.minutes_after, coarse = true)

@Composable
private fun duration(millis: Long, dayRes: Int, hourRes: Int, minuteRes: Int, coarse: Boolean = false): String {
    val safe = millis.coerceAtLeast(0)
    val days = TimeUnit.MILLISECONDS.toDays(safe).toInt()
    val hours = (TimeUnit.MILLISECONDS.toHours(safe) % 24).toInt()
    val minutes = (TimeUnit.MILLISECONDS.toMinutes(safe) % 60).toInt()
    val d = pluralStringResource(dayRes, days, days)
    val h = pluralStringResource(hourRes, hours, hours)
    return when {
        days > 0 && hours > 0 && !coarse -> stringResource(R.string.duration_and, d, h)
        days > 0 -> d
        hours > 0 -> h
        else -> pluralStringResource(minuteRes, minutes, minutes)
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
