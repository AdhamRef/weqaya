package com.weqaya.protect.ui.home

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink300
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Teal400

/**
 * The shield. This is the app's whole answer to "am I protected?", and for most
 * users it's the only thing on screen they'll read.
 *
 * Three deliberate choices:
 *
 *  - The states differ by COLOUR and by MOTION, never by colour alone. Red/green
 *    is the single most common form of colour-blindness, and "is my family
 *    protected" is not a question anyone should have to squint at. Protected
 *    breathes; unprotected is inert and grey.
 *  - Only the protected state animates. A pulsing red shield would read as an
 *    emergency, and protection being off is usually the user's own choice.
 *  - The whole thing carries one contentDescription and hides its parts from the
 *    accessibility tree, so TalkBack announces "الحماية مفعّلة" rather than
 *    walking a pile of decorative boxes.
 */
@Composable
fun ShieldIndicator(
    state: ProtectionState,
    modifier: Modifier = Modifier,
) {
    val isOn = state is ProtectionState.On
    val isConnecting = state is ProtectionState.Connecting
    val isFailed = state is ProtectionState.Failed

    val status = when {
        isOn -> stringResource(R.string.home_status_on)
        isConnecting -> stringResource(R.string.home_status_connecting)
        isFailed -> stringResource(R.string.home_status_failed)
        else -> stringResource(R.string.home_status_off)
    }

    // Fades between states rather than snapping: the transition is what tells the
    // user their tap did something.
    val ringColor by animateColorAsState(
        targetValue = when {
            isOn -> Mint300
            isFailed -> Alert500
            isConnecting -> Teal400
            // Ink200, not Ink300: the icon sitting on this is Ink400, and against
            // Ink300 the two mid-greys wash into each other. "Off" should read as
            // quiet and empty, not muddy.
            else -> Ink200
        },
        animationSpec = tween(450),
        label = "shield-ring",
    )

    // White on every filled state; only the pale "off" disc takes a dark glyph.
    val glyphColor by animateColorAsState(
        targetValue = if (state is ProtectionState.Off) Ink400 else Color.White,
        animationSpec = tween(450),
        label = "shield-glyph",
    )

    val transition = rememberInfiniteTransition(label = "shield-pulse")

    // A slow halo, only while protected — the visual equivalent of a heartbeat.
    val haloScale by transition.animateFloat(
        initialValue = 1f,
        targetValue = 1.18f,
        animationSpec = infiniteRepeatable(
            animation = tween(2200),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "halo-scale",
    )
    val haloAlpha by transition.animateFloat(
        initialValue = 0.28f,
        targetValue = 0.05f,
        animationSpec = infiniteRepeatable(
            animation = tween(2200),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "halo-alpha",
    )

    Box(
        modifier = modifier
            .size(184.dp)
            // One node for the whole indicator; children are decorative.
            .semantics(mergeDescendants = true) { contentDescription = status },
        contentAlignment = Alignment.Center,
    ) {
        if (isOn) {
            Box(
                Modifier
                    .size(168.dp)
                    .scale(haloScale)
                    .alpha(haloAlpha)
                    .clip(CircleShape)
                    .background(Mint300),
            )
        }

        Box(
            Modifier
                .size(142.dp)
                .clip(CircleShape)
                .background(if (isOn) Mint300.copy(alpha = 0.14f) else Ink200.copy(alpha = 0.6f)),
        )

        Box(
            Modifier
                .size(112.dp)
                .clip(CircleShape)
                .background(
                    if (isOn) {
                        Brush.linearGradient(listOf(Mint300, Teal400))
                    } else {
                        Brush.linearGradient(listOf(ringColor, ringColor))
                    },
                ),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                painter = painterResource(R.drawable.ic_shield),
                contentDescription = null,
                tint = glyphColor,
                modifier = Modifier.size(54.dp),
            )
        }
    }
}
