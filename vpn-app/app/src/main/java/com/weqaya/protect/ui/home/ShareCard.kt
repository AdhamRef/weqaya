package com.weqaya.protect.ui.home

import android.content.Context
import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.HorizontalDivider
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
import com.weqaya.protect.ui.components.StatusPill
import com.weqaya.protect.ui.components.starPattern
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Mint200
import com.weqaya.protect.ui.theme.Teal700

/** The invitation to pass protection on: a word from the heart, the verse the app is named after, one button. */
@Composable
fun ShareCard() {
    val context = LocalContext.current
    val message = stringResource(R.string.share_message)
    Column(
        Modifier
            .fillMaxWidth()
            .clip(CardShape)
            .background(Brush.verticalGradient(listOf(Brand900, Brand800, Teal700)))
            .starPattern(Mint200.copy(alpha = 0.10f), step = 64.dp)
            .padding(horizontal = 22.dp, vertical = 26.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        StatusPill(
            stringResource(R.string.share_badge),
            Icons.Rounded.Favorite,
            fg = Mint200,
            bg = Color.White.copy(alpha = 0.10f),
        )
        Spacer(Modifier.height(16.dp))
        Text(
            stringResource(R.string.share_title),
            style = MaterialTheme.typography.headlineMedium,
            color = Color.White,
            textAlign = TextAlign.Center,
            modifier = Modifier.semantics { heading() },
        )
        Spacer(Modifier.height(10.dp))
        Text(
            stringResource(R.string.share_body),
            style = MaterialTheme.typography.bodyLarge,
            color = Brand100,
            textAlign = TextAlign.Center,
        )
        HorizontalDivider(Modifier.padding(vertical = 18.dp), color = Color.White.copy(alpha = 0.14f))
        Text(
            stringResource(R.string.share_ayah),
            style = MaterialTheme.typography.titleLarge,
            color = Color.White,
            textAlign = TextAlign.Center,
        )
        Text(stringResource(R.string.share_ayah_ref), style = MaterialTheme.typography.labelMedium, color = Mint200)
        Spacer(Modifier.height(20.dp))
        GradientButton(
            stringResource(R.string.share_action),
            { share(context, message) },
            tone = ButtonTone.OnDark,
            icon = Icons.Rounded.Share,
        )
    }
}

private fun share(context: Context, text: String) {
    runCatching {
        context.startActivity(
            Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null),
        )
    }
}
