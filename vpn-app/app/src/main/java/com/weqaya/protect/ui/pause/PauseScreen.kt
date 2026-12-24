package com.weqaya.protect.ui.pause

import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.ButtonTone
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.starPattern
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Mint200
import com.weqaya.protect.ui.theme.Teal700

/** «وقفة»: a calm page opened from the notification that follows a block. */
@Composable
fun PauseScreen(onClose: () -> Unit, onContact: () -> Unit) {
    val context = LocalContext.current
    PauseContent(
        onLeave = {
            onClose()
            // The phone's own home screen, not the page they came from.
            runCatching {
                context.startActivity(
                    Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                )
            }
        },
        onContact = onContact,
        onClose = onClose,
    )
}

/** Nothing here counts, times or asks: it can be closed at any moment. */
@Composable
fun PauseContent(onLeave: () -> Unit, onContact: () -> Unit, onClose: () -> Unit) {
    BoxWithConstraints(
        Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Brand900, Brand800, Teal700)))
            .starPattern(Color.White.copy(alpha = 0.10f))
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        Column(
            // The buttons rest at the bottom when there is room, and scroll when there isn't.
            Modifier
                .verticalScroll(rememberScrollState())
                .fillMaxWidth()
                .heightIn(min = maxHeight)
                .padding(horizontal = 24.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.SpaceBetween,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                Mascot(Mood.Happy, Modifier.height(88.dp))
                Spacer(Modifier.height(14.dp))
                Text(
                    stringResource(R.string.pause_title),
                    style = MaterialTheme.typography.headlineMedium,
                    color = Color.White,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.semantics { heading() },
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    stringResource(R.string.pause_body),
                    style = MaterialTheme.typography.bodyLarge,
                    color = Color.White.copy(alpha = 0.9f),
                    textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(18.dp))
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clip(CardShape)
                        .background(Color.White.copy(alpha = 0.12f))
                        .padding(horizontal = 18.dp, vertical = 16.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        stringResource(R.string.pause_dua),
                        style = MaterialTheme.typography.headlineSmall,
                        color = Color.White,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        stringResource(R.string.pause_dua_source),
                        style = MaterialTheme.typography.bodySmall,
                        color = Mint200,
                        textAlign = TextAlign.Center,
                    )
                }
                Spacer(Modifier.height(18.dp))
                Text(
                    stringResource(R.string.pause_next),
                    style = MaterialTheme.typography.bodyLarge,
                    color = Color.White,
                    textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(20.dp))
            }

            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                GradientButton(stringResource(R.string.pause_leave), onLeave, tone = ButtonTone.OnDark)
                Spacer(Modifier.height(16.dp))
                Text(
                    stringResource(R.string.pause_talk),
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color.White.copy(alpha = 0.9f),
                    textAlign = TextAlign.Center,
                )
                QuietButton(stringResource(R.string.settings_support), onContact, color = Mint200)
                QuietButton(stringResource(R.string.action_close), onClose, color = Color.White)
            }
        }
    }
}
