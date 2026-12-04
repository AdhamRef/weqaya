package com.weqaya.protect

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.ui.WeqayaNavHost
import com.weqaya.protect.ui.theme.WeqayaTheme
import dagger.hilt.android.AndroidEntryPoint
import javax.inject.Inject

/**
 * The app's only Activity. Android's VPN consent dialog and the battery and
 * device-admin prompts can only be launched from an Activity.
 */
@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    @Inject lateinit var guard: Guard

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        handle(intent)

        setContent {
            WeqayaTheme {
                Surface(modifier = Modifier.windowInsetsPadding(WindowInsets.systemBars)) {
                    WeqayaNavHost()
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    /** Reopened because protection was switched off: turn it straight back on. */
    private fun handle(intent: Intent?) {
        if (intent?.getBooleanExtra(Guard.EXTRA_AUTO_ENABLE, false) == true) {
            guard.autoEnableRequest.value = true
        }
    }
}
