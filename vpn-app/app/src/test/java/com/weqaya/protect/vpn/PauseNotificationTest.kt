package com.weqaya.protect.vpn

import android.app.Application
import android.app.Notification
import android.app.NotificationManager
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.MainActivity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** A lock screen and a passer-by must learn nothing from it. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class PauseNotificationTest {
    @Test fun `silent, hidden on a locked screen, and opens the pause`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val system = app.getSystemService(NotificationManager::class.java)
        Notifications(app).apply { ensureChannels(); pause() }

        val channel = system.getNotificationChannel(Notifications.CHANNEL_PAUSE)
        assertEquals(NotificationManager.IMPORTANCE_LOW, channel.importance)
        assertEquals(Notification.VISIBILITY_SECRET, channel.lockscreenVisibility)

        val posted = shadowOf(system).getNotification(Notifications.ID_PAUSE)
        assertEquals(Notifications.CHANNEL_PAUSE, posted.channelId)
        assertEquals(Notification.VISIBILITY_SECRET, posted.visibility)
        val intent = shadowOf(posted.contentIntent).savedIntent
        assertTrue(intent.getBooleanExtra(MainActivity.EXTRA_PAUSE, false))
    }
}
