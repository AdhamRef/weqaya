package com.weqaya.protect.ui.home

import android.content.Context
import android.content.Intent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.weqaya.protect.R
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Teal500
import kotlinx.coroutines.delay

private val HADITHS = listOf(
    R.string.share_hadith_1 to R.string.share_hadith_1_ref,
    R.string.share_hadith_2 to R.string.share_hadith_2_ref,
    R.string.share_hadith_3 to R.string.share_hadith_3_ref,
)

/**
 * The invitation to pass protection on, rooted in the Quran and Sunnah: the
 * verse the app is named after, a rotating hadith on the reward of guiding
 * others to good, and one big button that shares a ready-made message.
 */
@Composable
fun ShareCard() {
    val context = LocalContext.current
    val message = stringResource(R.string.share_message)

    var index by remember { mutableIntStateOf(0) }
    LaunchedEffect(Unit) {
        while (true) {
            delay(6_000)
            index = (index + 1) % HADITHS.size
        }
    }

    // A slow "heartbeat" on the badge's heart: alive, not distracting.
    val pulse by rememberInfiniteTransition(label = "pulse").animateFloat(
        initialValue = 1f,
        targetValue = 1.18f,
        animationSpec = infiniteRepeatable(tween(900), RepeatMode.Reverse),
        label = "pulse",
    )

    val shape = RoundedCornerShape(30.dp)
    Box(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(Brand900, Brand500, Teal500))),
    ) {
        // Big faint shield behind the text — the brand, as a watermark.
        Icon(
            painter = painterResource(R.drawable.ic_shield),
            contentDescription = null,
            tint = Color.White,
            modifier = Modifier
                .size(190.dp)
                .align(Alignment.TopStart)
                .offset(x = (-40).dp, y = (-30).dp)
                .alpha(0.07f),
        )

        Column(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(
                Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(Color.White.copy(alpha = 0.14f))
                    .padding(horizontal = 14.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    Icons.Filled.Favorite,
                    contentDescription = null,
                    tint = Mint300,
                    modifier = Modifier.size(14.dp).scale(pulse),
                )
                Spacer(Modifier.width(6.dp))
                Text(stringResource(R.string.share_badge), style = MaterialTheme.typography.labelLarge, color = Color.White)
            }

            Spacer(Modifier.height(18.dp))
            Text(
                stringResource(R.string.share_ayah),
                style = MaterialTheme.typography.titleLarge.copy(fontSize = 21.sp, lineHeight = 36.sp),
                color = Color.White,
                textAlign = TextAlign.Center,
                fontWeight = FontWeight.Bold,
            )
            Text(
                stringResource(R.string.share_ayah_ref),
                style = MaterialTheme.typography.labelMedium,
                color = Mint300,
            )

            Spacer(Modifier.height(18.dp))
            // The rotating hadith, on a frosted panel.
            Column(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(Color.White.copy(alpha = 0.10f))
                    .border(BorderStroke(1.dp, Color.White.copy(alpha = 0.16f)), RoundedCornerShape(20.dp))
                    .padding(16.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                AnimatedContent(
                    targetState = index,
                    transitionSpec = {
                        (fadeIn(tween(500)) + slideInVertically { it / 3 }) togetherWith
                            (fadeOut(tween(300)) + slideOutVertically { -it / 3 })
                    },
                    label = "hadith",
                    modifier = Modifier.heightIn(min = 88.dp),
                ) { i ->
                    val (text, ref) = HADITHS[i]
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            stringResource(text),
                            style = MaterialTheme.typography.bodyLarge.copy(lineHeight = 30.sp),
                            color = Color.White,
                            textAlign = TextAlign.Center,
                            fontWeight = FontWeight.Bold,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            stringResource(ref),
                            style = MaterialTheme.typography.labelMedium,
                            color = Color.White.copy(alpha = 0.7f),
                        )
                    }
                }
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    HADITHS.indices.forEach { i ->
                        Box(
                            Modifier
                                .height(6.dp)
                                .width(if (i == index) 18.dp else 6.dp)
                                .clip(CircleShape)
                                .background(Color.White.copy(alpha = if (i == index) 0.95f else 0.35f)),
                        )
                    }
                }
            }

            Spacer(Modifier.height(16.dp))
            Text(
                stringResource(R.string.share_body),
                style = MaterialTheme.typography.bodyMedium.copy(lineHeight = 26.sp),
                color = Color.White.copy(alpha = 0.92f),
                textAlign = TextAlign.Center,
            )

            Spacer(Modifier.height(20.dp))
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                // Primary: the system share sheet — every app the user has.
                Row(
                    Modifier
                        .weight(1f)
                        .height(56.dp)
                        .clip(RoundedCornerShape(18.dp))
                        .background(Color.White)
                        .clickable { shareText(context, message) },
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.Share, contentDescription = null, tint = Brand800, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        stringResource(R.string.share_action),
                        style = MaterialTheme.typography.labelLarge,
                        color = Brand800,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Spacer(Modifier.width(10.dp))
                // WhatsApp is where this audience actually shares.
                Row(
                    Modifier
                        .height(56.dp)
                        .clip(RoundedCornerShape(18.dp))
                        .background(Color(0xFF25D366))
                        .clickable { shareWhatsApp(context, message) }
                        .padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.AutoMirrored.Filled.Chat, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        stringResource(R.string.share_whatsapp),
                        style = MaterialTheme.typography.labelLarge,
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            Spacer(Modifier.height(12.dp))
            Text(
                stringResource(R.string.share_footer),
                style = MaterialTheme.typography.bodySmall,
                color = Color.White.copy(alpha = 0.75f),
                textAlign = TextAlign.Center,
            )
        }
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
