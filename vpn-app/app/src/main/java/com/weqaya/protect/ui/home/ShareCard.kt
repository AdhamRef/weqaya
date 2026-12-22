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
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.ButtonTone
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.StatusPill
import com.weqaya.protect.ui.components.starPattern
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Gold200
import com.weqaya.protect.ui.theme.Teal700
import java.util.concurrent.TimeUnit

private val HADITHS = listOf(
    R.string.share_hadith_1 to R.string.share_hadith_1_ref,
    R.string.share_hadith_2 to R.string.share_hadith_2_ref,
    R.string.share_hadith_3 to R.string.share_hadith_3_ref,
)

/**
 * The invitation to pass protection on: the verse the app is named after, one
 * hadith a day, and WhatsApp first because that's where this audience shares.
 *
 * The hadith changes daily rather than sliding past on a timer: scripture isn't
 * a banner, and text that moves while it's being read is hard to read.
 */
@Composable
fun ShareCard() {
    val context = LocalContext.current
    val message = stringResource(R.string.share_message)
    val (hadith, source) = remember {
        HADITHS[(TimeUnit.MILLISECONDS.toDays(System.currentTimeMillis()) % HADITHS.size).toInt()]
    }

    Column(
        Modifier
            .fillMaxWidth()
            .clip(CardShape)
            .background(Brush.verticalGradient(listOf(Brand900, Brand800, Teal700)))
            .starPattern(Gold200.copy(alpha = 0.16f), step = 64.dp)
            .padding(horizontal = 22.dp, vertical = 26.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        StatusPill(
            stringResource(R.string.share_badge),
            Icons.Rounded.Favorite,
            fg = Gold200,
            bg = Color.White.copy(alpha = 0.10f),
        )
        Spacer(Modifier.height(18.dp))
        Text(
            stringResource(R.string.share_ayah),
            style = MaterialTheme.typography.headlineSmall,
            color = Color.White,
            textAlign = TextAlign.Center,
        )
        Text(stringResource(R.string.share_ayah_ref), style = MaterialTheme.typography.labelMedium, color = Gold200)
        Spacer(Modifier.height(18.dp))
        Text(
            stringResource(hadith),
            style = MaterialTheme.typography.bodyLarge,
            color = Color.White,
            textAlign = TextAlign.Center,
        )
        Text(stringResource(source), style = MaterialTheme.typography.labelMedium, color = Gold200)
        Spacer(Modifier.height(22.dp))
        GradientButton(
            stringResource(R.string.share_whatsapp),
            { shareWhatsApp(context, message) },
            tone = ButtonTone.OnDark,
            icon = Icons.AutoMirrored.Rounded.Chat,
        )
        Spacer(Modifier.height(10.dp))
        SecondaryButton(
            stringResource(R.string.share_action),
            { shareText(context, message) },
            icon = Icons.Rounded.Share,
            onDark = true,
        )
        Spacer(Modifier.height(14.dp))
        Text(
            stringResource(R.string.share_footer),
            style = MaterialTheme.typography.bodyMedium,
            color = Color.White.copy(alpha = 0.82f),
            textAlign = TextAlign.Center,
        )
    }
}

private fun shareText(context: Context, text: String) {
    runCatching {
        context.startActivity(
            Intent.createChooser(
                Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text),
                null,
            ),
        )
    }
}

/** Straight into WhatsApp (or WhatsApp Business); the share sheet if neither is installed. */
private fun shareWhatsApp(context: Context, text: String) {
    val base = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
    for (pkg in listOf("com.whatsapp", "com.whatsapp.w4b")) {
        if (runCatching { context.startActivity(Intent(base).setPackage(pkg)) }.isSuccess) return
    }
    shareText(context, text)
}
