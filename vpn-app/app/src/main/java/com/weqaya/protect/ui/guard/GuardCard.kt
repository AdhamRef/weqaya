package com.weqaya.protect.ui.guard

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.center
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.weqaya.protect.ui.components.ButtonTone
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Mint200
import com.weqaya.protect.ui.theme.Mint300
import kotlin.math.PI
import kotlin.math.sin
import kotlinx.coroutines.delay

/** What the card says. */
data class GuardCardText(val title: Int, val body: Int, val button: Int, val encourage: Int? = null)

/**
 * The page the guard shows after leaving a screen that would stop protection. It may be met
 * in a hard moment, so it is a quiet place rather than a barrier: the shield looks at
 * whoever is there, follows a finger, laughs when tapped, and its halo breathes slowly.
 */
@Composable
fun GuardCard(
    text: GuardCardText,
    mood: Mood,
    onButton: () -> Unit,
    bars: PaddingValues = PaddingValues(),
) {
    var face by remember { mutableStateOf(Offset.Zero) }
    var gaze by remember { mutableStateOf<Offset?>(null) }
    var touching by remember { mutableStateOf(false) }
    // It keeps looking for a moment, then goes back to its own thoughts.
    LaunchedEffect(touching) {
        if (!touching) {
            delay(1_200)
            gaze = null
        }
    }

    BoxWithConstraints(
        Modifier
            .fillMaxSize()
            .nightSky()
            // Watched on the way down and never consumed: buttons and scrolling work as usual.
            .pointerInput(Unit) {
                val reach = 170.dp.toPx()
                awaitEachGesture {
                    do {
                        val event = awaitPointerEvent(PointerEventPass.Initial)
                        val finger = event.changes.first()
                        touching = finger.pressed
                        val d = (finger.position - face) / reach
                        gaze = Offset(d.x.coerceIn(-1f, 1f), d.y.coerceIn(-1f, 1f))
                    } while (event.changes.any { it.pressed })
                    touching = false
                }
            },
    ) {
        val short = maxHeight < 520.dp
        val sideways = short && maxWidth > maxHeight
        Column(
            Modifier.fillMaxSize().padding(bars).padding(horizontal = 28.dp, vertical = if (short) 14.dp else 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // The words scroll on a small phone, sideways, or with a large font. The button
            // below doesn't: the way out is always in sight.
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth()) {
                Column(
                    Modifier.verticalScroll(rememberScrollState()).fillMaxWidth().heightIn(min = maxHeight),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    if (sideways) {
                        // A phone on its side: no height to spare, so the face sits beside the words.
                        Row(Modifier.widthIn(max = 640.dp), verticalAlignment = Alignment.CenterVertically) {
                            BreathingFace(mood, gaze, small = true) { face = it }
                            Spacer(Modifier.width(24.dp))
                            Words(text, Modifier.weight(1f))
                        }
                    } else {
                        BreathingFace(mood, gaze, small = short) { face = it }
                        Spacer(Modifier.height(if (short) 8.dp else 20.dp))
                        Words(text, Modifier.widthIn(max = 440.dp))
                    }
                }
            }
            Spacer(Modifier.height(if (short) 10.dp else 20.dp))
            GradientButton(
                stringResource(text.button),
                onButton,
                Modifier.widthIn(max = 440.dp),
                tone = ButtonTone.OnDark,
            )
        }
    }
}

@Composable
private fun Words(text: GuardCardText, modifier: Modifier) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            stringResource(text.title),
            style = MaterialTheme.typography.headlineLarge,
            color = Color.White,
            textAlign = TextAlign.Center,
            modifier = Modifier.semantics { heading() },
        )
        Spacer(Modifier.height(10.dp))
        Text(
            stringResource(text.body),
            style = MaterialTheme.typography.bodyLarge,
            color = Brand100,
            textAlign = TextAlign.Center,
        )
        if (text.encourage != null) {
            Spacer(Modifier.height(22.dp))
            Text(
                stringResource(text.encourage),
                style = MaterialTheme.typography.titleLarge,
                color = Mint200,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(CardShape)
                    .background(Color.White.copy(alpha = 0.09f))
                    .border(1.dp, Color.White.copy(alpha = 0.10f), CardShape)
                    .padding(horizontal = 20.dp, vertical = 18.dp),
            )
        }
    }
}

/** The shield inside three soft rings that widen and settle at the pace of a calm breath. */
@Composable
private fun BreathingFace(mood: Mood, gaze: Offset?, small: Boolean, onPlaced: (Offset) -> Unit) {
    val breath by rememberInfiniteTransition(label = "halo").animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(4_000, easing = CubicBezierEasing(0.45f, 0f, 0.55f, 1f)), RepeatMode.Reverse),
        label = "breath",
    )
    // Arrives gently, a little springy.
    val arrive = remember { Animatable(0.86f) }
    LaunchedEffect(Unit) { arrive.animateTo(1f, spring(dampingRatio = 0.55f, stiffness = Spring.StiffnessLow)) }

    Box(
        Modifier
            .size(if (small) 150.dp else 264.dp)
            .onGloballyPositioned { onPlaced(it.boundsInRoot().center) }
            .drawBehind {
                val full = size.minDimension / 2
                drawCircle(
                    Brush.radialGradient(listOf(Mint300.copy(alpha = 0.34f + 0.12f * breath), Mint300.copy(alpha = 0f)), size.center, full),
                    full,
                )
                listOf(0.66f, 0.79f, 0.92f).forEachIndexed { i, at ->
                    drawCircle(
                        Mint300.copy(alpha = (0.34f - 0.10f * i) * (0.55f + 0.45f * breath)),
                        radius = full * (at - 0.10f * (1f - breath)),
                        style = Stroke(1.5.dp.toPx()),
                    )
                }
            },
        contentAlignment = Alignment.Center,
    ) {
        Mascot(
            mood,
            Modifier
                .height(if (small) 86.dp else 138.dp)
                .graphicsLayer {
                    scaleX = arrive.value
                    scaleY = arrive.value
                    // It leans a little towards what it looks at.
                    rotationZ = (gaze?.x ?: 0f) * 3f
                },
            gaze = gaze,
        )
    }
}

/** The app icon's quiet sky: night blue, and a few small stars that fade in and out. */
@Composable
private fun Modifier.nightSky(): Modifier {
    val time by rememberInfiniteTransition(label = "sky").animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(9_000, easing = LinearEasing)),
        label = "twinkle",
    )
    return background(Brush.verticalGradient(listOf(Color(0xFF24456F), Color(0xFF182F4E), Color(0xFF0C1829))))
        .drawBehind {
            STARS.forEachIndexed { i, (x, y, r) ->
                val twinkle = 0.5f + 0.5f * sin(2 * PI * (time + i * 0.137f)).toFloat()
                drawCircle(
                    Color(0xFFEAF6FF).copy(alpha = 0.25f + 0.6f * twinkle),
                    radius = r.dp.toPx(),
                    center = Offset(x * size.width, y * size.height),
                )
            }
        }
}

/** Across, down, and size: kept to the edges, away from the words. */
private val STARS = listOf(
    Triple(0.10f, 0.07f, 1.6f), Triple(0.27f, 0.04f, 1.0f), Triple(0.46f, 0.08f, 1.2f), Triple(0.71f, 0.05f, 1.8f),
    Triple(0.90f, 0.10f, 1.1f), Triple(0.06f, 0.20f, 1.0f), Triple(0.94f, 0.24f, 1.7f), Triple(0.08f, 0.35f, 1.5f),
    Triple(0.92f, 0.39f, 1.0f), Triple(0.04f, 0.52f, 1.0f), Triple(0.96f, 0.56f, 1.3f), Triple(0.07f, 0.70f, 1.6f),
    Triple(0.93f, 0.74f, 1.0f), Triple(0.05f, 0.95f, 1.2f), Triple(0.95f, 0.96f, 1.5f),
)
