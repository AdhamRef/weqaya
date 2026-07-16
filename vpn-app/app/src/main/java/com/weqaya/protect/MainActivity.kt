package com.weqaya.protect

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.weqaya.protect.ui.WeqayaNavHost
import com.weqaya.protect.ui.theme.WeqayaTheme
import dagger.hilt.android.AndroidEntryPoint

/**
 * The app's only Activity.
 *
 * It exists for two reasons beyond hosting Compose: Android's VPN consent dialog
 * can only be launched from an Activity, and so can the battery-optimisation
 * exemption. Everything else lives in the service, which must keep running long
 * after this is gone.
 */
@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        setContent {
            WeqayaTheme {
                Surface(
                    modifier = Modifier
                        // Edge-to-edge draws under the status and navigation
                        // bars; without this the header sits beneath the clock
                        // and the last row hides behind the gesture pill.
                        .windowInsetsPadding(WindowInsets.systemBars),
                ) {
                    WeqayaNavHost()
                }
            }
        }
    }
}
