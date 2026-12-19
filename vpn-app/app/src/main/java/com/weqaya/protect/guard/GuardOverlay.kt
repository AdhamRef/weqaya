package com.weqaya.protect.guard

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import com.weqaya.protect.MainActivity
import com.weqaya.protect.R
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The full-screen card the guard puts over a screen that would stop protection.
 *
 * A window ("display over other apps") rather than an Activity: since Android
 * 15, an app may start an Activity from the background only while it already
 * shows such a window — so the card itself must be the window, and its button
 * is what's then allowed to go home or open the app.
 *
 * Plain views, not Compose: an overlay has no Activity lifecycle to host it.
 */
@Singleton
class GuardOverlay @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val main = Handler(Looper.getMainLooper())
    private var view: View? = null

    val isShowing: Boolean get() = view != null

    /** A guarded screen was opened: cover it, and offer the way home. */
    fun showBlock() = show(
        title = R.string.block_title,
        body = R.string.block_body,
        extra = R.string.block_encourage,
        button = R.string.block_ok,
    ) {
        launch(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME))
    }

    /** An app built to get around filtering was opened: cover it, send them home. */
    fun showBypassApp() = show(
        title = R.string.bypass_title,
        body = R.string.bypass_body,
        extra = R.string.block_encourage,
        button = R.string.block_ok,
    ) {
        launch(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME))
    }

    /** Protection was switched off while committed: one tap brings it back. */
    fun showReenable() = show(
        title = R.string.reenable_title,
        body = R.string.reenable_body,
        extra = null,
        button = R.string.reenable_action,
    ) {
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
        val v = view ?: return
        view = null
        runCatching { context.getSystemService(WindowManager::class.java)?.removeView(v) }
    }

    private fun show(title: Int, body: Int, extra: Int?, button: Int, onButton: () -> Unit) {
        main.post {
            if (view != null || !Settings.canDrawOverlays(context)) return@post
            val v = build(title, body, extra, button, onButton)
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
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.OPAQUE,
            )
            runCatching {
                context.getSystemService(WindowManager::class.java)?.addView(v, params)
                view = v
            }.onFailure { VpnLog.w("could not show the guard overlay", it) }
        }
    }

    private fun dp(value: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), context.resources.displayMetrics,
    ).toInt()

    @SuppressLint("SetTextI18n")
    private fun build(title: Int, body: Int, extra: Int?, button: Int, onButton: () -> Unit): View {
        val brand = Color.parseColor("#2E5077")
        val ink = Color.parseColor("#4A5A73")

        // Back acts like the button: never back into the covered screen.
        val root = object : LinearLayout(context) {
            override fun dispatchKeyEvent(event: KeyEvent): Boolean {
                if (event.keyCode == KeyEvent.KEYCODE_BACK) {
                    if (event.action == KeyEvent.ACTION_UP) onButton()
                    return true
                }
                return super.dispatchKeyEvent(event)
            }
        }.apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.WHITE)
            setPadding(dp(32), dp(32), dp(32), dp(32))
            isFocusable = true
            isFocusableInTouchMode = true
            layoutDirection = View.LAYOUT_DIRECTION_RTL
        }

        fun text(res: Int, size: Float, color: Int, bold: Boolean, top: Int) = TextView(context).apply {
            setText(res)
            textSize = size
            setTextColor(color)
            gravity = Gravity.CENTER
            if (bold) setTypeface(typeface, Typeface.BOLD)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(top) }
        }

        root.addView(text(R.string.app_name, 16f, brand, true, 0))
        root.addView(text(title, 24f, brand, true, 20))
        root.addView(text(body, 17f, ink, false, 12))
        if (extra != null) root.addView(text(extra, 18f, brand, true, 20))

        val action = TextView(context).apply {
            setText(button)
            textSize = 17f
            setTextColor(Color.WHITE)
            setTypeface(typeface, Typeface.BOLD)
            gravity = Gravity.CENTER
            background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(brand)
            }
            setPadding(dp(24), dp(16), dp(24), dp(16))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply { topMargin = dp(36) }
            setOnClickListener { onButton() }
        }
        root.addView(action)
        root.post { root.requestFocus() }
        return root
    }
}
