package com.weqaya.protect.guard

import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.KeyEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.widget.FrameLayout
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleRegistry
import androidx.lifecycle.setViewTreeLifecycleOwner
import androidx.savedstate.SavedStateRegistry
import androidx.savedstate.SavedStateRegistryController
import androidx.savedstate.SavedStateRegistryOwner
import androidx.savedstate.setViewTreeSavedStateRegistryOwner
import com.weqaya.protect.MainActivity
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.guard.GuardCard
import com.weqaya.protect.ui.guard.GuardCardText
import com.weqaya.protect.ui.theme.WeqayaTheme
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The full-screen card the guard shows after leaving a screen that would stop
 * protection.
 *
 * A window ("display over other apps") rather than an Activity. Android hides it
 * while Settings or a system dialog is in front, so it is never the barrier itself:
 * [goHome] is, and the card is what the person then sees.
 *
 * Compose in a bare window: there is no Activity behind it to give it a lifecycle, so it
 * brings its own ([CardOwner]).
 */
@Singleton
class GuardOverlay @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val main = Handler(Looper.getMainLooper())
    private var view: View? = null
    private var owner: CardOwner? = null

    /** Leave whatever is in front. Allowed from the background by "display over apps". */
    fun goHome() {
        runCatching {
            context.startActivity(
                Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
        }.onFailure { VpnLog.w("could not go home", it) }
    }

    /** One of the guard's own switches was turned off: open the app to restore it. */
    fun showGuardOff() = show(GuardCardText(R.string.guard_off_title, R.string.guard_off_body, R.string.guard_off_action), Mood.Focus) {
        launch(Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP))
    }

    /** A guarded screen was opened: cover it, and offer the way home. */
    fun showBlock() = show(LOCKED, Mood.Wink) {
        launch(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME))
    }

    /** An app built to get around filtering was opened: cover it, send them home. */
    fun showBypassApp() = show(BYPASS, Mood.Wink) {
        launch(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME))
    }

    /** Protection was switched off while committed: one tap brings it back. */
    fun showReenable() = show(REENABLE, Mood.Worried) {
        launch(
            Intent(context, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra(Guard.EXTRA_AUTO_ENABLE, true),
        )
    }

    fun hide() = main.post { removeNow() }

    private fun launch(intent: Intent) {
        runCatching { context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            .onFailure { VpnLog.w("overlay could not launch", it) }
        // Removed after the launch, so the window is still visible at the
        // moment the start is checked.
        main.postDelayed({ removeNow() }, 300)
    }

    private fun removeNow() {
        val card = view ?: return
        view = null
        runCatching { context.getSystemService(WindowManager::class.java)?.removeView(card) }
        owner?.end()
        owner = null
    }

    private fun show(text: GuardCardText, mood: Mood, onButton: () -> Unit) {
        main.post {
            if (view != null || !Settings.canDrawOverlays(context)) return@post
            val windows = context.getSystemService(WindowManager::class.java) ?: return@post
            val life = CardOwner()
            val card = build(windows, life, text, mood, onButton)
            val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            } else {
                @Suppress("DEPRECATION")
                WindowManager.LayoutParams.TYPE_PHONE
            }
            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                type,
                // Accelerated by hand: only an Activity's own window gets it by itself.
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.OPAQUE,
            ).apply {
                // The sky runs behind the phone's bars and camera cut-out, with no strips of
                // wallpaper left above and below. The words keep clear of them ([barsOf]).
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    fitInsetsTypes = 0
                    layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                }
            }
            runCatching {
                windows.addView(card, params)
                view = card
                owner = life
            }.onFailure {
                life.end()
                VpnLog.w("could not show the guard overlay", it)
            }
        }
    }

    private fun build(windows: WindowManager, life: CardOwner, text: GuardCardText, mood: Mood, onButton: () -> Unit): View {
        // Back acts like the button: never back into the covered screen.
        val root = object : FrameLayout(context) {
            override fun dispatchKeyEvent(event: KeyEvent): Boolean {
                if (event.keyCode == KeyEvent.KEYCODE_BACK) {
                    if (event.action == KeyEvent.ACTION_UP) onButton()
                    return true
                }
                return super.dispatchKeyEvent(event)
            }
        }
        root.setViewTreeLifecycleOwner(life)
        root.setViewTreeSavedStateRegistryOwner(life)
        root.isFocusableInTouchMode = true
        root.addView(
            ComposeView(context).apply {
                setContent {
                    // Read again when the phone is turned.
                    val bars = remember(LocalConfiguration.current) { barsOf(windows, resources.displayMetrics.density) }
                    WeqayaTheme { GuardCard(text, mood, onButton, bars) }
                }
            },
        )
        root.post { root.requestFocus() }
        return root
    }

    /**
     * Room for the status bar, the navigation bar and the camera, asked of the phone itself:
     * makers don't all report them to a window like this one.
     */
    private fun barsOf(windows: WindowManager, density: Float): PaddingValues {
        // Before Android 11 the window already ends above the navigation bar.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return PaddingValues(top = 24.dp)
        val bars = windows.currentWindowMetrics.windowInsets.getInsetsIgnoringVisibility(
            WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout(),
        )
        return PaddingValues.Absolute((bars.left / density).dp, (bars.top / density).dp, (bars.right / density).dp, (bars.bottom / density).dp)
    }

    /** A lifecycle for a window that has no Activity: running from showing to removal. */
    private class CardOwner : SavedStateRegistryOwner {
        private val registry = LifecycleRegistry(this)
        private val saved = SavedStateRegistryController.create(this)
        override val lifecycle: Lifecycle get() = registry
        override val savedStateRegistry: SavedStateRegistry get() = saved.savedStateRegistry

        init {
            saved.performRestore(null)
            registry.currentState = Lifecycle.State.RESUMED
        }

        fun end() {
            registry.currentState = Lifecycle.State.DESTROYED
        }
    }

    companion object {
        val LOCKED = GuardCardText(R.string.block_title, R.string.block_body, R.string.block_ok, R.string.block_encourage)
        val BYPASS = GuardCardText(R.string.bypass_title, R.string.bypass_body, R.string.block_ok, R.string.block_encourage)
        val REENABLE = GuardCardText(R.string.reenable_title, R.string.reenable_body, R.string.reenable_action)
    }
}
