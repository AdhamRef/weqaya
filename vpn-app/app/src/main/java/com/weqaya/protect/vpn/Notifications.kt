package com.weqaya.protect.vpn

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.weqaya.protect.MainActivity
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.ReviewStatus
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Every notification the app can post.
 *
 * The bar is high on purpose: a parent silences an app that nags, and a silenced
 * app can't tell them the one thing that matters — that protection lapsed. So
 * there are few channels, and only real incidents are allowed to make a
 * sound.
 */
@Singleton
class Notifications @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    companion object {
        /** The ongoing "protection is on" notice. Silent, permanent, unremovable. */
        const val CHANNEL_STATUS = "protection_status"

        /** Protection stopped, or the session expired. Allowed to interrupt. */
        const val CHANNEL_ALERTS = "protection_alerts"

        /** «وقفة», after a block. Silent, and its own so it can be switched off alone. */
        const val CHANNEL_PAUSE = "protection_pause"

        const val ID_FOREGROUND = 1001
        const val ID_PAUSE = 1020
        const val ID_ALERT = 1002
        /** Its own id: news about protection must not replace our answer. */
        const val ID_ANSWER = 1003
        const val ID_REPLY = 1004
        const val ID_SETUP = 1005

        /** The weekly check and milestones. Silent, and can be switched off on its own. */
        const val CHANNEL_WEEKLY = "protection_weekly"
        const val ID_WEEKLY = 1010
        const val ID_FRIDAY = 1011
    }

    private val manager = NotificationManagerCompat.from(context)

    fun ensureChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        ensurePauseChannel()

        val status = NotificationChannel(
            CHANNEL_STATUS,
            context.getString(R.string.channel_status_name),
            // MIN, because Android forces a VPN's foreground notification to be
            // visible and we refuse to also make it noisy. It's a reassurance,
            // not an event.
            NotificationManager.IMPORTANCE_MIN,
        ).apply {
            description = context.getString(R.string.channel_status_desc)
            setShowBadge(false)
        }

        val alerts = NotificationChannel(
            CHANNEL_ALERTS,
            context.getString(R.string.channel_alerts_name),
            NotificationManager.IMPORTANCE_HIGH,
        ).apply {
            description = context.getString(R.string.channel_alerts_desc)
        }

        val weekly = NotificationChannel(
            CHANNEL_WEEKLY,
            context.getString(R.string.channel_weekly_name),
            NotificationManager.IMPORTANCE_LOW,
        ).apply { description = context.getString(R.string.channel_weekly_desc) }

        val system = context.getSystemService(NotificationManager::class.java)
        system?.createNotificationChannel(weekly)
        system?.createNotificationChannels(listOf(status, alerts))
    }

    private fun ensurePauseChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val pause = NotificationChannel(
            CHANNEL_PAUSE,
            context.getString(R.string.channel_pause_name),
            NotificationManager.IMPORTANCE_LOW,
        ).apply {
            description = context.getString(R.string.channel_pause_desc)
            setShowBadge(false)
            lockscreenVisibility = Notification.VISIBILITY_SECRET
        }
        context.getSystemService(NotificationManager::class.java)?.createNotificationChannel(pause)
    }

    /**
     * Something was blocked: offers «وقفة». It takes nothing about the site, on
     * purpose, so nothing about it can ever be shown. Hidden on a locked screen, kept
     * off a paired watch, and gone by itself soon after.
     */
    fun pause() {
        if (!manager.areNotificationsEnabled()) return
        val open = PendingIntent.getActivity(
            context,
            // Its own code: extras alone don't tell two pending intents apart.
            ID_PAUSE,
            Intent(context, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(MainActivity.EXTRA_PAUSE, true),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL_PAUSE)
            .setSmallIcon(R.drawable.ic_shield_notification)
            .setContentTitle(context.getString(R.string.notif_pause_title))
            .setContentText(context.getString(R.string.notif_pause_text))
            .setContentIntent(open)
            .setAutoCancel(true)
            .setSilent(true)
            .setLocalOnly(true)
            .setTimeoutAfter(PauseRules.REST_MS)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_SECRET)
            .build()
        runCatching { manager.notify(ID_PAUSE, notification) }
    }

    private fun openApp(): PendingIntent = PendingIntent.getActivity(
        context,
        0,
        Intent(context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    /**
     * The foreground-service notification.
     *
     * Doubles as the honest disclosure Android intends it to be: the user can
     * see at a glance that a VPN is running and that it is ours.
     */
    fun foreground(profileName: String?): Notification =
        NotificationCompat.Builder(context, CHANNEL_STATUS)
            .setSmallIcon(R.drawable.ic_shield_notification)
            .setContentTitle(context.getString(R.string.notif_running_title))
            .setContentText(
                profileName?.let { context.getString(R.string.notif_running_text_profile, it) }
                    ?: context.getString(R.string.notif_running_text),
            )
            .setContentIntent(openApp())
            .setOngoing(true)
            .setShowWhen(false)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            // Show on the lock screen without leaking which profile is active —
            // a profile can be named after a person.
            .setVisibility(NotificationCompat.VISIBILITY_SECRET)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build()

    private fun alert(title: String, body: String, id: Int = ID_ALERT, channel: String = CHANNEL_ALERTS, timeout: Long = 0) {
        // POST_NOTIFICATIONS is a runtime permission from API 33. Posting
        // without it is a silent no-op, but notify() would also throw on some
        // OEM builds, so check rather than catch.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return
        }

        val notification = NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_shield_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(openApp())
            .setAutoCancel(true)
            .setPriority(if (channel == CHANNEL_ALERTS) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_LOW)
            .apply { if (timeout > 0) setTimeoutAfter(timeout) }
            .build()

        runCatching { manager.notify(id, notification) }
    }

    fun protectionStopped() = alert(
        context.getString(R.string.notif_stopped_title),
        context.getString(R.string.notif_stopped_text),
    )

    /** One of the guard's switches was turned off (website build). */
    fun guardOff() = alert(
        context.getString(R.string.guard_off_title),
        context.getString(R.string.guard_off_body),
    )

    /** The lock against uninstalling was taken off in Settings (website build). */
    fun adminOff() = alert(
        context.getString(R.string.notif_admin_title),
        context.getString(R.string.notif_admin_text),
        ID_SETUP,
    )

    /** Protection runs, but it can still be removed or stopped from Settings (website build). */
    fun finishSetup() = alert(
        context.getString(R.string.notif_setup_title),
        context.getString(R.string.notif_setup_text),
        ID_SETUP,
    )

    /** Once a week: how many of the last seven days protection ran. */
    fun weekly(days: Int, stepLeft: Boolean) {
        val ran = if (days >= 7) context.getString(R.string.weekly_all)
        else context.resources.getQuantityString(R.plurals.weekly_some, days, days)
        alert(
            context.getString(if (days >= 7) R.string.weekly_title else R.string.weekly_title_some),
            if (stepLeft) ran + " " + context.getString(R.string.weekly_step) else ran,
            ID_WEEKLY,
            CHANNEL_WEEKLY,
        )
    }

    fun milestone(days: Int) = alert(
        context.getString(if (days >= 90) R.string.milestone_90 else if (days >= 30) R.string.milestone_30 else R.string.milestone_7),
        context.getString(
            if (days >= 90) R.string.milestone_90_body else if (days >= 30) R.string.milestone_30_body else R.string.milestone_7_body,
        ),
        ID_WEEKLY,
        CHANNEL_WEEKLY,
    )

    /** «جمعة مباركة»: silent, once, and gone by the evening. */
    fun friday() = alert(
        context.getString(R.string.friday_title),
        context.getString(R.string.friday_body),
        ID_FRIDAY,
        CHANNEL_WEEKLY,
        timeout = 9L * 60 * 60 * 1000,
    )

    /** Keep the ongoing notice honest while a lost tunnel is being brought back. */
    fun showWaiting() {
        runCatching {
            manager.notify(
                ID_FOREGROUND,
                NotificationCompat.Builder(context, CHANNEL_STATUS)
                    .setSmallIcon(R.drawable.ic_shield_notification)
                    .setContentTitle(context.getString(R.string.notif_stopped_title))
                    .setContentText(context.getString(R.string.notif_stopped_text))
                    .setContentIntent(openApp())
                    .setOngoing(true)
                    .build(),
            )
        }
    }

    fun showRunning(profileName: String?) {
        runCatching { manager.notify(ID_FOREGROUND, foreground(profileName)) }
    }

    fun protectionResumed() = alert(
        context.getString(R.string.notif_resumed_title),
        context.getString(R.string.notif_resumed_text),
    )

    /** Someone answered a request to stop protection or delete the account. */
    fun answered(request: ReviewRequest) {
        val delete = request.kind == ReviewKind.Delete
        val title = when (request.status) {
            ReviewStatus.Approved -> R.string.approved_title
            ReviewStatus.Declined -> if (delete) R.string.declined_delete_title else R.string.declined_stop_title
            ReviewStatus.Pending -> R.string.notif_message_title
        }
        val body = request.reply.ifBlank {
            context.getString(if (request.allowUninstall) R.string.approved_uninstall else R.string.approved_stop)
        }
        alert(context.getString(title), body, ID_ANSWER)
    }

    /** We answered in «تواصل معنا». The text stays in the app: a lock screen isn't private. */
    fun replied() = alert(
        context.getString(R.string.contact_reply_title),
        context.getString(R.string.contact_reply_notif),
        ID_REPLY,
    )

    /** Released: reminders to switch protection back on or finish setup no longer apply. */
    fun clearReminders() {
        manager.cancel(ID_ALERT)
        manager.cancel(ID_SETUP)
    }

    fun clearReplied() = manager.cancel(ID_REPLY)

    fun accountDeleted() = alert(
        context.getString(R.string.notif_deleted_title),
        context.getString(R.string.notif_deleted_text),
        ID_ANSWER,
    )

    fun sessionExpired() = alert(
        context.getString(R.string.notif_expired_title),
        context.getString(R.string.notif_expired_text),
    )
}
