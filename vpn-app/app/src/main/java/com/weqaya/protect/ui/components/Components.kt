package com.weqaya.protect.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.ui.theme.Ink50
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.Teal400
import com.weqaya.protect.ui.theme.Teal500

/**
 * The page wash: two very faint, cool clouds high on an otherwise white screen.
 *
 * Deliberately restrained. An earlier version leaned on the site's mint, which
 * read as a *green app* rather than a serious one — and green is the colour this
 * product reserves for a single meaning ("you are protected"). Spending it on
 * decoration made the one place it matters say less. So the background is nearly
 * neutral: enough tint that a sparse screen doesn't look unfinished, not enough
 * to be noticed.
 *
 * Drawn behind the scroll viewport, so it stays put while content moves over it.
 */
fun Modifier.auroraBackground(): Modifier = this.drawBehind {
    drawRect(Surface)
    drawRect(
        Brush.radialGradient(
            colors = listOf(Brand500.copy(alpha = 0.07f), Color.Transparent),
            center = Offset(size.width * 0.92f, size.height * 0.02f),
            radius = size.minDimension * 0.95f,
        ),
    )
    drawRect(
        Brush.radialGradient(
            colors = listOf(Teal400.copy(alpha = 0.06f), Color.Transparent),
            center = Offset(size.width * 0.04f, size.height * 0.14f),
            radius = size.minDimension * 0.8f,
        ),
    )
}

/**
 * The primary sweep — navy into teal.
 *
 * The site's CTA runs on to mint; here it stops at teal. On a phone the button
 * is a much larger share of the screen, and the third stop tipped it from
 * confident into loud.
 */
val BrandGradient = Brush.horizontalGradient(
    0f to Brand500,
    1f to Teal500,
)

/**
 * The primary call to action: a restrained navy-to-teal sweep with a soft shadow
 * in the same family. One of these per screen, and never next to another.
 */
@Composable
fun GradientButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    leadingIcon: (@Composable () -> Unit)? = null,
) {
    val shape = RoundedCornerShape(20.dp)
    Box(
        modifier
            .fillMaxWidth()
            .height(58.dp)
            .shadow(
                elevation = if (enabled) 10.dp else 0.dp,
                shape = shape,
                ambientColor = Brand500,
                spotColor = Brand500,
            )
            .clip(shape)
            .background(if (enabled) BrandGradient else Brush.horizontalGradient(listOf(Ink200, Ink200)))
            .clickable(enabled = enabled && !loading, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        if (loading) {
            LoadingDots(color = Color.White)
        } else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (leadingIcon != null) {
                    leadingIcon()
                    Spacer(Modifier.size(10.dp))
                }
                Text(
                    text = text,
                    style = MaterialTheme.typography.labelLarge,
                    color = if (enabled) Color.White else Ink400,
                )
            }
        }
    }
}

/**
 * The site's card: generous radius, hairline border, no elevation.
 *
 * Weqaya's surfaces are separated by whitespace and a 1px border rather than
 * Material's drop shadows — shadows would read as heavier and more "app-like"
 * than the calm the brand is going for.
 */
@Composable
fun WeqayaCard(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(Modifier.padding(20.dp)) { content() }
    }
}

/**
 * The privacy reassurance, shown on the screens that come before the system's
 * VPN dialog.
 *
 * This is not decoration and shouldn't be trimmed for space. The app asks a
 * non-technical parent to approve a dialog that says, in effect, "this app can
 * monitor your traffic" — the scariest sentence Android shows a normal user. If
 * we haven't already answered that fear in our own words, the honest user says
 * no, and the ones who say yes are trusting us blindly, which is worse.
 */
@Composable
fun TrustCard(modifier: Modifier = Modifier) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = Ink50),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    ) {
        Column(Modifier.padding(20.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier
                        .size(36.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Brush.linearGradient(listOf(Teal400, Brand500))),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        painter = painterResource(R.drawable.ic_shield),
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(20.dp),
                    )
                }
                Spacer(Modifier.size(12.dp))
                Text(
                    text = stringResource(R.string.trust_title),
                    style = MaterialTheme.typography.titleMedium,
                    color = Brand800,
                )
            }
            Spacer(Modifier.height(12.dp))
            listOf(
                R.string.trust_no_browsing,
                R.string.trust_no_servers,
                R.string.trust_local_vpn,
            ).forEach { line ->
                TrustLine(stringResource(line))
            }
        }
    }
}

@Composable
private fun TrustLine(text: String) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 4.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Box(
            Modifier
                .padding(top = 9.dp)
                .size(6.dp)
                .clip(RoundedCornerShape(3.dp))
                .background(Teal400),
        )
        Spacer(Modifier.size(10.dp))
        Text(
            text = text,
            style = MaterialTheme.typography.bodyMedium,
            color = Ink600,
        )
    }
}

@Composable
fun LoadingDots(modifier: Modifier = Modifier, color: Color = MaterialTheme.colorScheme.primary) {
    CircularProgressIndicator(
        modifier = modifier.size(20.dp),
        color = color,
        strokeWidth = 2.dp,
    )
}
