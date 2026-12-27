package com.weqaya.protect.guard

import android.app.Application
import android.content.Intent
import android.os.Looper
import android.view.KeyEvent
import android.view.View
import android.view.View.MeasureSpec
import android.view.WindowManager
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.MainActivity
import java.time.Duration
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadow.api.Shadow
import org.robolectric.shadows.ShadowChoreographer
import org.robolectric.shadows.ShadowSettings
import org.robolectric.shadows.ShadowWindowManagerImpl

/**
 * The guard's card, put up in a window of its own as on a phone: from the oldest Android the
 * app installs on to the newest we can run. A crash here would take protection down with it.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [24, 28, 30, 32, 34, 35], application = Application::class, qualifiers = "w360dp-h640dp-xhdpi")
class GuardOverlayTest {
    private val app = ApplicationProvider.getApplicationContext<Application>()
    private val overlay = GuardOverlay(app)
    private val windows: ShadowWindowManagerImpl =
        Shadow.extract(app.getSystemService(WindowManager::class.java))

    @Before fun prepare() {
        ShadowSettings.setCanDrawOverlays(true)
        // The face never stops moving: frames come with the clock, or the test never ends.
        ShadowChoreographer.setPaused(true)
        ShadowChoreographer.setFrameDelay(Duration.ofMillis(16))
    }

    private fun settle(ms: Long = 50) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms))

    /** Shown, and measured as the phone would, so everything in it is really composed. */
    private fun card(): View {
        settle()
        val card = windows.views.single()
        card.measure(MeasureSpec.makeMeasureSpec(720, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(1280, MeasureSpec.EXACTLY))
        card.layout(0, 0, 720, 1280)
        settle()
        return card
    }

    private fun back(card: View) {
        card.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_BACK))
        card.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_BACK))
    }

    @Test fun `the locked page shows, and Back goes home and closes it`() {
        overlay.showBlock()
        back(card())
        val home = shadowOf(app).nextStartedActivity
        assertEquals(Intent.ACTION_MAIN, home.action)
        assertTrue(Intent.CATEGORY_HOME in home.categories)
        settle(400)
        assertTrue(windows.views.isEmpty())
    }

    @Test fun `every card can be shown and closed, one after another`() {
        listOf(overlay::showBlock, overlay::showBypassApp, overlay::showReenable, overlay::showGuardOff).forEach { show ->
            show()
            assertNotNull(card())
            overlay.hide()
            settle()
            assertTrue(windows.views.isEmpty())
        }
    }

    @Test fun `asking for protection back opens the app`() {
        overlay.showReenable()
        back(card())
        val opened = shadowOf(app).nextStartedActivity
        assertEquals(MainActivity::class.java.name, opened.component?.className)
        assertTrue(opened.getBooleanExtra(Guard.EXTRA_AUTO_ENABLE, false))
    }

    @Test fun `asked twice, it shows once, and not at all without permission`() {
        overlay.showBlock()
        overlay.showBlock()
        settle()
        assertEquals(1, windows.views.size)
        overlay.hide()
        settle()
        ShadowSettings.setCanDrawOverlays(false)
        overlay.showBlock()
        settle()
        assertTrue(windows.views.isEmpty())
    }
}
