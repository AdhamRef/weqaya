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
import com.weqaya.protect.domain.model.HomeDevice
import com.weqaya.protect.domain.model.HomeMark
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.SetupStep
import com.weqaya.protect.ui.components.BottomNav
import com.weqaya.protect.ui.components.Tab
import com.weqaya.protect.ui.setup.SetupGuideContent
import com.weqaya.protect.ui.setup.SetupGuideUiState
import com.weqaya.protect.ui.theme.WeqayaTheme
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** «احمِ البيت كله» at the top of the devices tab, to `build/screens`. See [ScreenshotTest]. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(
    sdk = [34],
    application = Application::class,
    qualifiers = "ar-rEG-w360dp-h760dp-xhdpi",
)
class HomeDevicesScreenshotTest {

    @get:Rule val rule = createComposeRule()

    private fun shot(name: String, content: @Composable () -> Unit) {
        // The mascot and halo never stop moving, so the clock is driven by hand.
        rule.mainClock.autoAdvance = false
        lateinit var view: View
        rule.setContent {
            view = LocalView.current
            WeqayaTheme { Box(Modifier.fillMaxSize()) { content() } }
        }
        rule.mainClock.advanceTimeBy(1_200)
        val image = rule.runOnIdle { render(view.rootView) }
        val out = File("build/screens").apply { mkdirs() }
        File(out, "$name.png").outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    /**
     * Compose's own `captureToImage` waits for a redraw that never comes while the
     * clock is held still, so draw the view directly — through the hardware path,
     * because shadows don't exist on a software canvas.
     */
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

    private fun guide(device: String, label: String) = SetupGuide(device, label, 5, steps = List(5) { SetupStep(detail = "") })

    private val samsung = SetupStep(
        "تلفزيون سامسونج",
        "لتلفزيون سامسونج فقط: افتح (Settings) [[Settings]] ثم (All Settings) ثم (Connection) ثم (Network) ثم (Network Status) " +
            "ثم (IP Settings) ثم (DNS Setting)، واختر (Enter manually). اكتب {{primary}} واضغط (OK).",
    )
    private val ready = SetupGuideUiState(
        loading = false,
        guides = listOf(
            guide("android", "أندرويد").copy(chosen = true),
            guide("windows", "ويندوز"),
            guide("mac", "ماك"),
            guide("iphone", "آيفون / آيباد"),
            SetupGuide("tv", "التلفزيون", 5, steps = listOf(samsung), values = mapOf("primary" to "1.1.1.3")),
            guide("router", "الراوتر"),
        ),
        marks = emptyMap(),
    )
    private val marked = ready.copy(
        marks = mapOf(HomeDevice.Router to HomeMark.Done, HomeDevice.Phone to HomeMark.Done, HomeDevice.Tv to HomeMark.Absent),
    )

    private fun tab(name: String, state: SetupGuideUiState) = shot(name) {
        Column {
            Box(Modifier.weight(1f)) { SetupGuideContent(state) }
            BottomNav(Tab.Devices) {}
        }
    }

    @Test fun first() = tab("36-home-devices", ready)

    @Test @Config(qualifiers = "+h2200dp")
    fun ticked() = tab("36-home-devices-ticked", marked)

    @Test @Config(qualifiers = "+h2200dp")
    fun saveFailed() = tab("36-home-devices-save-failed", marked.copy(markFailed = true))

    /** The ticks couldn't be loaded, and the server is too old to have a TV guide. */
    @Test @Config(qualifiers = "+h2200dp")
    fun noMarks() = tab("36-home-devices-no-marks", ready.copy(marks = null, guides = ready.guides.filter { it.device != "tv" }))

    @Test @Config(fontScale = 1.4f, qualifiers = "+h2600dp")
    fun largeFont() = tab("36-home-devices-large-font", marked)

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h2600dp")
    fun largeFontSmall() = tab("36-home-devices-large-font-small", ready)

    @Test fun tvGuide() = tab("36-home-devices-tv-guide", ready.copy(openGuide = 4))
}
