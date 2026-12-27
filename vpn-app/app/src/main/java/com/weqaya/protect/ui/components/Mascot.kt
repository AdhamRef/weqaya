package com.weqaya.protect.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.StartOffset
import androidx.compose.animation.core.StartOffsetType
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateOffsetAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalView
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Ink300
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.util.tick
import kotlin.math.PI
import kotlin.math.sin
import kotlinx.coroutines.delay

/** What the shield's face is saying. */
enum class Mood {
    /** Protected: a wink. */
    Wink,

    /** A greeting: both eyes open, smiling. */
    Happy,

    /** Off. Asleep, not angry: turning it off was the user's own choice. */
    Sleep,

    /** Working on it. */
    Focus,

    /** Protection stopped on its own. */
    Worried,

    /** Tapped: laughing, for a moment. */
    Giggle,
}

/**
 * The logo itself, alive. The drawing is the logo's (white shield, mint-to-navy rim, one eye,
 * a wink and a smile); only movement is added: it floats, breathes, blinks, looks around, and
 * now and then opens the winking eye. It answers "am I protected?" with an expression.
 *
 * Drawn in the same 728×820 coordinates as the website's (components/ui/shield-face.tsx).
 * Decorative: whatever hosts it must say the state in words. Tapping it is only play
 * ([onTap] may add to it), so it isn't announced as a button.
 *
 * [gaze]: something to look at, from -1 to 1 across and down. It opens both eyes and follows
 * it; null, and it looks around by itself.
 */
@Composable
fun Mascot(mood: Mood, modifier: Modifier = Modifier, onTap: () -> Unit = {}, gaze: Offset? = null) {
    val loop = rememberInfiniteTransition(label = "mascot")
    // Two on one screen never blink together.
    val offset = remember { StartOffset((0..4_000).random(), StartOffsetType.FastForward) }
    val open by loop.animateFloat(
        initialValue = 1f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            keyframes {
                durationMillis = 4_200
                1f at 3_800
                0.08f at 3_920
                1f at 4_060
            },
            initialStartOffset = offset,
        ),
        label = "blink",
    )
    // One slow breath: up and down, and a little wider at the bottom of it.
    val breath by loop.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            tween(if (mood == Mood.Sleep) 2_800 else 1_900, easing = FastOutSlowInEasing),
            RepeatMode.Reverse,
        ),
        label = "breath",
    )
    // A glance to one side, back, then to the other.
    val glance by loop.animateFloat(
        initialValue = 0f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            keyframes {
                durationMillis = 7_600
                0f at 2_600
                -1f at 2_900
                -1f at 3_900
                0f at 4_200
                0f at 5_400
                1f at 5_700
                1f at 6_600
                0f at 6_900
            },
        ),
        label = "glance",
    )

    // The logo winks. For a moment every few seconds that eye opens, then it winks again.
    val peek by loop.animateFloat(
        initialValue = 0f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            keyframes {
                durationMillis = 8_400
                0f at 6_200
                1f at 6_260
                1f at 7_700
                0f at 7_760
            },
        ),
        label = "peek",
    )

    val follow by animateOffsetAsState(gaze ?: Offset.Zero, spring(stiffness = Spring.StiffnessLow), label = "gaze")

    val view = LocalView.current
    val tapped by rememberUpdatedState(onTap)
    val hop = remember { Animatable(0f) }
    var taps by remember { mutableIntStateOf(0) }
    var giggling by remember { mutableStateOf(false) }
    LaunchedEffect(taps) {
        if (taps == 0) return@LaunchedEffect
        giggling = true
        hop.snapTo(0f)
        hop.animateTo(1f, tween(620, easing = FastOutSlowInEasing))
        hop.snapTo(0f)
        delay(900)
        giggling = false
    }
    // Worry isn't something to laugh about: something needs doing.
    val shown = if (giggling && mood != Mood.Worried) Mood.Giggle else mood

    Canvas(
        modifier
            .aspectRatio(728f / 820f)
            .pointerInput(Unit) {
                detectTapGestures {
                    view.tick()
                    taps++
                    tapped()
                }
            },
    ) {
        // Squash, leap, land.
        val leap = sin(hop.value * PI).toFloat()
        val squash = sin(hop.value * 2 * PI).toFloat()
        scale(size.width / 728f, size.height / 820f, pivot = Offset.Zero) {
            withTransform({
                translate(top = -22f * breath - 70f * leap)
                scale(
                    1f + 0.012f * (1f - breath) + 0.06f * squash,
                    1f - 0.012f * (1f - breath) - 0.07f * squash,
                    pivot = Offset(364f, 816f),
                )
            }) {
                if (gaze != null) creature(shown, open, follow, peek = true)
                else creature(shown, open, Offset(glance, follow.y), peek > 0.5f)
            }
        }
    }
}

private fun DrawScope.creature(mood: Mood, open: Float, glance: Offset, peek: Boolean) {
    drawPath(
        OUTER,
        Brush.linearGradient(
            colors = when (mood) {
                Mood.Sleep -> listOf(Ink300, Ink400)
                Mood.Worried -> listOf(Color(0xFFFCD34D), Color(0xFFFBBF24), Color(0xFFF59E0B))
                // Sampled from the logo file.
                else -> listOf(Color(0xFF76D1BB), Color(0xFF56989D), Brand500)
            },
            start = Offset(40f, 80f),
            end = Offset(640f, 720f),
        ),
    )
    drawPath(INNER, Color.White)

    when (mood) {
        Mood.Wink -> {
            eye(LEFT_EYE, open, glance)
            if (peek) eye(RIGHT_EYE, open, glance) else wink()
            smile()
        }
        Mood.Happy -> {
            eye(LEFT_EYE, open, glance)
            eye(RIGHT_EYE, open, glance)
            smile()
        }
        Mood.Giggle -> {
            curve(185f, 346f, 241f, 276f, 297f, 346f)
            curve(425f, 346f, 481f, 276f, 537f, 346f)
            curve(270f, 462f, 364f, 590f, 458f, 462f)
        }
        Mood.Sleep -> {
            curve(190f, 330f, 241f, 390f, 292f, 330f)
            curve(436f, 330f, 487f, 390f, 538f, 330f)
            curve(330f, 490f, 364f, 508f, 398f, 490f)
        }
        Mood.Focus -> {
            eye(LEFT_EYE, open, glance)
            eye(RIGHT_EYE, open, glance)
            curve(322f, 492f, 364f, 506f, 406f, 492f)
        }
        Mood.Worried -> {
            eye(LEFT_EYE, open, Offset(0f, glance.y), y = 353f)
            eye(RIGHT_EYE, open, Offset(0f, glance.y), y = 353f)
            curve(180f, 256f, 225f, 230f, 276f, 220f)
            curve(548f, 256f, 503f, 230f, 452f, 220f)
            curve(296f, 524f, 364f, 464f, 432f, 524f)
        }
    }
}

private const val LEFT_EYE = 241f
private const val RIGHT_EYE = 484f

private val OUTER = Path().apply {
    moveTo(364f, 4f)
    cubicTo(280f, 4f, 230f, 92f, 20f, 130f)
    quadraticTo(5f, 133f, 5f, 150f)
    cubicTo(5f, 480f, 130f, 700f, 364f, 816f)
    cubicTo(598f, 700f, 723f, 480f, 723f, 150f)
    quadraticTo(723f, 133f, 708f, 130f)
    cubicTo(498f, 92f, 448f, 4f, 364f, 4f)
    close()
}

private val INNER = Path().apply {
    moveTo(364f, 57f)
    cubicTo(306f, 57f, 250f, 132f, 59f, 176f)
    cubicTo(62f, 450f, 176f, 650f, 364f, 756f)
    cubicTo(552f, 650f, 666f, 450f, 669f, 176f)
    cubicTo(478f, 132f, 422f, 57f, 364f, 57f)
    close()
}

/** [open]: 1 is wide, 0 shut. [glance]: where it looks, from -1 to 1 each way. */
private fun DrawScope.eye(x: Float, open: Float, glance: Offset, y: Float = 335f) =
    withTransform({
        translate(left = glance.x * 18f, top = glance.y * 16f)
        scale(1f, open, Offset(x, y))
    }) {
        drawOval(Brand500, Offset(x - 67f, y - 76f), Size(134f, 152f))
        drawCircle(Color.White, 27f, Offset(x - 35f, y - 31f))
    }

private fun DrawScope.smile() = line(SMILE)

private fun DrawScope.wink() = line(WINK)

private val SMILE = Path().apply {
    moveTo(285f, 475f)
    cubicTo(317f, 531f, 411f, 531f, 443f, 475f)
}

private val WINK = Path().apply {
    moveTo(425f, 338f)
    cubicTo(459f, 307f, 503f, 307f, 537f, 338f)
}

private fun DrawScope.line(path: Path) =
    drawPath(path, Brand500, style = Stroke(width = 27f, cap = StrokeCap.Round, join = StrokeJoin.Round))

private fun DrawScope.curve(x1: Float, y1: Float, cx: Float, cy: Float, x2: Float, y2: Float) =
    line(
        Path().apply {
            moveTo(x1, y1)
            quadraticTo(cx, cy, x2, y2)
        },
    )
