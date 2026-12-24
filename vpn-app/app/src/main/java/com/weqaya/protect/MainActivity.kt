package com.weqaya.protect

import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.weqaya.protect.data.remote.AppIcons
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.ui.WeqayaNavHost
import com.weqaya.protect.ui.components.LocalAppLogos
import com.weqaya.protect.ui.theme.WeqayaTheme
import dagger.hilt.android.AndroidEntryPoint
import java.util.Locale
import javax.inject.Inject

/**
 * The app's only Activity. Android's VPN consent dialog and the battery and
 * device-admin prompts can only be launched from an Activity.
 */
@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    companion object {
        /** Opened from the «وقفة» notification. */
        const val EXTRA_PAUSE = "weqaya.pause"
    }

    @Inject lateinit var guard: Guard
    @Inject lateinit var icons: AppIcons

    private var pauseAsked by mutableStateOf(false)

    /**
     * Resources always resolve as Egyptian Arabic, whatever the phone's language:
     * it gives plurals their Arabic forms and numbers their Arabic digits, which
     * the copy uses throughout.
     */
    override fun attachBaseContext(newBase: Context) {
        val config = Configuration(newBase.resources.configuration).apply { setLocale(Locale("ar", "EG")) }
        super.attachBaseContext(newBase.createConfigurationContext(config))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        handle(intent)
        // A rebuilt activity gets its old intent again; only a fresh one is a tap.
        if (savedInstanceState == null) askPause(intent)

        setContent {
            WeqayaTheme {
                // Edge to edge: each screen handles its own insets, so the navy
                // hero can run under the status bar.
                Surface(color = MaterialTheme.colorScheme.background) {
                    CompositionLocalProvider(LocalAppLogos provides icons) {
                        WeqayaNavHost(pauseAsked = pauseAsked, onPauseOpened = { pauseAsked = false })
                    }
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        guard.onAppResumed()
    }

    override fun onPause() {
        guard.onAppPaused()
        super.onPause()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
        askPause(intent)
    }

    private fun askPause(intent: Intent?) {
        // Coming back through Recents replays the last intent: that isn't a tap either.
        if (intent == null || intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        if (intent.getBooleanExtra(EXTRA_PAUSE, false)) pauseAsked = true
    }

    /** Reopened because protection was switched off: turn it straight back on. */
    private fun handle(intent: Intent?) {
        if (intent?.getBooleanExtra(Guard.EXTRA_AUTO_ENABLE, false) == true) {
            guard.autoEnableRequest.value = true
        }
    }
}
