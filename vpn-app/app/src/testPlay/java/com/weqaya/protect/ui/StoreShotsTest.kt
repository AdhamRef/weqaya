package com.weqaya.protect.ui

import android.app.Application
import android.graphics.Bitmap
import android.graphics.HardwareRenderer
import android.graphics.PixelFormat
import android.graphics.RenderNode
import android.media.ImageReader
import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.test.junit4.createComposeRule
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.SetupStep
import com.weqaya.protect.ui.components.BottomNav
import com.weqaya.protect.ui.components.Tab
import com.weqaya.protect.ui.home.HomeActions
import com.weqaya.protect.ui.home.HomeContent
import com.weqaya.protect.ui.home.HomeUiState
import com.weqaya.protect.ui.onboarding.OnboardingContent
import com.weqaya.protect.ui.pause.PauseContent
import com.weqaya.protect.ui.questionnaire.QuestionnaireActions
import com.weqaya.protect.ui.questionnaire.QuestionnaireContent
import com.weqaya.protect.ui.questionnaire.QuestionnaireUiState
import com.weqaya.protect.ui.recustomize.BlockingActions
import com.weqaya.protect.ui.recustomize.BlockingContent
import com.weqaya.protect.ui.recustomize.BlockingPage
import com.weqaya.protect.ui.recustomize.RecustomizeUiState
import com.weqaya.protect.ui.setup.SetupGuideContent
import com.weqaya.protect.ui.setup.SetupGuideUiState
import com.weqaya.protect.ui.theme.WeqayaTheme
import java.io.File
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * The pictures for the Google Play listing, to `build/store-shots`, 1080×1920 as Play wants.
 *
 * Only here, in the Play build's tests: the website build shows steps (blocking uninstall,
 * the guard) that this build doesn't have, and the listing must not show them.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], application = Application::class, qualifiers = "ar-rEG-w360dp-h640dp-xxhdpi")
class StoreShotsTest {

    @get:Rule val rule = createComposeRule()

    private fun shot(name: String, tab: Tab? = null, content: @Composable () -> Unit) {
        // The mascot never stops moving, so the clock is driven by hand.
        rule.mainClock.autoAdvance = false
        lateinit var view: View
        rule.setContent {
            view = LocalView.current
            WeqayaTheme {
                Column(Modifier.fillMaxSize()) {
                    Box(Modifier.weight(1f)) { content() }
                    if (tab != null) BottomNav(tab) {}
                }
            }
        }
        rule.mainClock.advanceTimeBy(2_000)
        val image = rule.runOnIdle { render(view.rootView) }
        val out = File("build/store-shots").apply { mkdirs() }
        File(out, "$name.png").outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    /** Through the hardware path, as in ScreenshotTest: shadows don't exist on a software canvas. */
    private fun render(view: View): Bitmap {
        val (w, h) = view.width to view.height
        val node = RenderNode("screen").apply { setPosition(0, 0, w, h) }
        view.draw(node.beginRecording(w, h))
        node.endRecording()
        return ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 1).use { reader ->
            val renderer = HardwareRenderer().apply {
                setSurface(reader.surface)
                setLightSourceGeometry(w / 2f, 0f, 1200f, 1600f)
                setLightSourceAlpha(0.04f, 0.19f)
                setContentRoot(node)
                createRenderRequest().setWaitForPresent(true).syncAndDraw()
            }
            val plane = reader.acquireNextImage().planes[0]
            val padded = Bitmap.createBitmap(plane.rowStride / plane.pixelStride, h, Bitmap.Config.ARGB_8888)
            padded.copyPixelsFromBuffer(plane.buffer)
            renderer.destroy()
            Bitmap.createBitmap(padded, 0, 0, w, h)
        }
    }

    private val profile = Profile("abc123", "abc123.dns.nextdns.io", "حمايتي")
    private val home = HomeUiState(
        account = Account("1", "أحمد محمود", "+201001234567"),
        selected = profile,
        protection = ProtectionState.On(profile, System.currentTimeMillis() - 3 * 86_400_000L - 4 * 3_600_000L),
        vendorDone = true,
        nativeDns = true,
        alwaysOn = true,
    )
    private val settings = ProfileSettings(
        categories = listOf("gambling", "dating"),
        security = mapOf("threatIntelligenceFeeds" to true, "googleSafeBrowsing" to true),
        denylist = listOf("example.com"),
    )
    private val blocking = RecustomizeUiState(loading = false, settings = settings, original = settings)

    private fun guide(device: String, label: String) = SetupGuide(device, label, 5, steps = List(5) { SetupStep(detail = "") })

    @Test fun home() = shot("1-home", Tab.Home) { HomeContent(home, HomeActions()) }

    @Test fun blocking() = shot("2-blocking", Tab.Blocking) { BlockingContent(blocking, BlockingActions()) }

    @Test fun welcome() = shot("3-welcome") { OnboardingContent({}, {}) }

    @Test fun audience() = shot("4-audience") { QuestionnaireContent(QuestionnaireUiState(), QuestionnaireActions()) }

    @Test fun devices() = shot("5-devices", Tab.Devices) {
        SetupGuideContent(
            SetupGuideUiState(
                loading = false,
                guides = listOf(
                    guide("android", "أندرويد").copy(chosen = true),
                    guide("windows", "ويندوز"),
                    guide("mac", "ماك"),
                    guide("iphone", "آيفون / آيباد"),
                    guide("tv", "التلفزيون"),
                    guide("router", "الراوتر"),
                ),
            ),
        )
    }

    @Test fun safety() = shot("6-safety", Tab.Blocking) { BlockingContent(blocking, BlockingActions(), BlockingPage.Safety) }

    @Test fun sites() = shot("7-sites", Tab.Blocking) { BlockingContent(blocking, BlockingActions(), BlockingPage.Sites) }

    @Test fun pause() = shot("8-pause") { PauseContent({}, {}, {}) }
}
