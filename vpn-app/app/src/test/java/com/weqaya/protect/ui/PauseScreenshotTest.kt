package com.weqaya.protect.ui

import android.app.Application
import android.graphics.Bitmap
import android.graphics.HardwareRenderer
import android.graphics.PixelFormat
import android.graphics.RenderNode
import android.media.ImageReader
import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.test.junit4.createComposeRule
import com.weqaya.protect.ui.pause.PauseContent
import com.weqaya.protect.ui.theme.WeqayaTheme
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** «وقفة» as people meet it, to `build/screens`. Same approach as [ScreenshotTest]. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(
    sdk = [34],
    application = Application::class,
    qualifiers = "ar-rEG-w360dp-h760dp-xhdpi",
)
class PauseScreenshotTest {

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

    @Test fun pause() = shot("40-pause") { PauseContent({}, {}, {}) }

    /** Tall enough to show the whole scroll: nothing may be clipped. */
    @Test @Config(fontScale = 1.4f, qualifiers = "+h1100dp")
    fun pauseLargeFont() = shot("40-pause-large-font") { PauseContent({}, {}, {}) }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h568dp")
    fun pauseSmallLargeFont() = shot("40-pause-small-large-font") { PauseContent({}, {}, {}) }
}
