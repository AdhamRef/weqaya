package com.weqaya.protect.guard

import android.app.Application
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.data.local.SecureStore
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.guard.Guard.SetupScreen
import kotlinx.serialization.json.Json
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowSystemClock
import java.time.Duration

/** A setup step opens a window onto one page, and it shuts when they come back. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class GuardSetupTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val guard = Guard(app, WeqayaStore(app, SecureStore(), Json), GuardOverlay(app))

    @Test fun `coming back to the app ends the allowance`() {
        guard.allowSetupScreens(SetupScreen.AppInfo)
        assertTrue(guard.setupAllowed(SetupScreen.AppInfo))
        assertFalse(guard.setupAllowed(SetupScreen.Vpn))
        guard.onAppResumed()
        ShadowSystemClock.advanceBy(Duration.ofSeconds(3))
        assertFalse(guard.anySetupAllowed())
    }

    @Test fun `it runs out on its own, and coming back never extends it`() {
        guard.allowSetupScreens(SetupScreen.Vpn)
        ShadowSystemClock.advanceBy(Duration.ofMinutes(2))
        assertFalse(guard.setupAllowed(SetupScreen.Vpn))
        guard.onAppResumed()
        assertFalse(guard.anySetupAllowed())
    }

    @Test fun `our own consent prompt survives the resume that precedes it`() {
        guard.allowSetupScreens(SetupScreen.VpnConsent)
        guard.onAppResumed()
        ShadowSystemClock.advanceBy(Duration.ofSeconds(10))
        assertTrue(guard.setupAllowed(SetupScreen.VpnConsent))
    }
}
