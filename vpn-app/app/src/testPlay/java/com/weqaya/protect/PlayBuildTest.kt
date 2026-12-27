package com.weqaya.protect

import android.Manifest
import android.app.Application
import android.content.pm.PackageManager
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.ui.home.HomeUiState
import com.weqaya.protect.ui.home.StepId
import com.weqaya.protect.ui.home.steps
import com.weqaya.protect.ui.recustomize.BlockingPage
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** Google Play's rules on removal: nothing that blocks it may ship in this build. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = Application::class)
class PlayBuildTest {
    @Test fun `no admin, no guard, no permissions for them`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val info = app.packageManager.getPackageInfo(
            app.packageName, PackageManager.GET_PERMISSIONS or PackageManager.GET_RECEIVERS,
        )
        val asked = info.requestedPermissions.orEmpty().toList()
        assertTrue(Manifest.permission.INTERNET in asked)
        assertFalse(Manifest.permission.PACKAGE_USAGE_STATS in asked)
        assertFalse(Manifest.permission.SYSTEM_ALERT_WINDOW in asked)
        assertFalse(info.receivers.orEmpty().any { it.permission == Manifest.permission.BIND_DEVICE_ADMIN })
        assertFalse(BuildConfig.HARD_LOCK)
        assertFalse(HomeUiState().steps().any { it.first == StepId.Admin || it.first == StepId.Guard })
    }

    @Test fun `nothing here switches ad blocking on`() = assertFalse(BlockingPage.Ads in BlockingPage.shown)

    /** Play forbids VPN apps that block ads, and here the app can always be removed. */
    @Test fun `the message people send promises neither`() {
        val message = ApplicationProvider.getApplicationContext<Application>().getString(R.string.share_message)
        assertFalse(message, message.contains("الإعلانات الضارة"))
        assertFalse(message, message.contains("طفلك إيقافها"))
    }
}
