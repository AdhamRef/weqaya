package com.weqaya.protect.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.theme.Brand400
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Ink300
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Teal400

/** What the shield's face is saying. */
enum class Mood {
    /** Protected — exactly the logo's wink. */
    Wink,

    /** A greeting: both eyes open, smiling. */
    Happy,

    /** Off. Asleep, not angry: turning it off was the user's own choice. */
    Sleep,

    /** Working on it. */
    Focus,

    /** Protection stopped on its own. */
    Worried,
}

/**
 * The logo, alive. The brand's mark is already a face, so it answers "am I
 * protected?" with an expression: awake and winking, or asleep.
 *
 * Drawn in the logo artwork's own 728×820 coordinates, so [Mood.Wink] matches
 * the launcher icon. Decorative: whatever hosts it must say the state in words.
 */
@Composable
fun Mascot(mood: Mood, modifier: Modifier = Modifier) {
    val loop = rememberInfiniteTransition(label = "mascot")
    // A blink every few seconds is enough to feel alive without nagging.
    val open by loop.animateFloat(
        initialValue = 1f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            keyframes {
                durationMillis = 4200
                1f at 3800
                0.08f at 3920
                1f at 4060
            },
        ),
        label = "blink",
    )
    val drift by loop.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1800), RepeatMode.Reverse),
        label = "drift",
    )

    Canvas(modifier.aspectRatio(728f / 820f)) {
        scale(size.width / 728f, size.height / 820f, pivot = Offset.Zero) {
            drawPath(
                OUTER,
                Brush.linearGradient(
                    colors = when (mood) {
                        Mood.Sleep -> listOf(Ink300, Ink400)
                        Mood.Worried -> listOf(Gold400, Alert500)
                        else -> listOf(Mint300, Teal400, Brand400)
                    },
                    start = Offset(40f, 80f),
                    end = Offset(640f, 720f),
                ),
            )
            drawPath(INNER, Color.White)

            when (mood) {
                Mood.Wink -> {
                    openEye(LEFT_EYE, open)
                    curve(425f, 338f, 481f, 268f, 537f, 338f)
                    smile()
                }
                Mood.Happy -> {
                    openEye(LEFT_EYE, open)
                    openEye(RIGHT_EYE, open)
                    smile()
                }
                Mood.Sleep -> {
                    curve(190f, 330f, 241f, 390f, 292f, 330f)
                    curve(436f, 330f, 487f, 390f, 538f, 330f)
                    curve(330f, 490f, 364f, 508f, 398f, 490f)
                }
                Mood.Focus -> {
                    openEye(LEFT_EYE, open, look = drift * 40f - 20f)
                    openEye(RIGHT_EYE, open, look = drift * 40f - 20f)
                    curve(322f, 492f, 364f, 506f, 406f, 492f)
                }
                Mood.Worried -> {
                    openEye(LEFT_EYE.copy(y = 355f), open)
                    openEye(RIGHT_EYE.copy(y = 355f), open)
                    curve(180f, 262f, 225f, 236f, 276f, 226f)
                    curve(548f, 262f, 503f, 236f, 452f, 226f)
                    curve(296f, 520f, 364f, 460f, 432f, 520f)
                }
            }
        }
    }
}

private val LEFT_EYE = Offset(241f, 335f)
private val RIGHT_EYE = Offset(487f, 335f)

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

private fun DrawScope.openEye(center: Offset, open: Float, look: Float = 0f) {
    val h = 148f * open
    drawOval(Brand500, Offset(center.x - 65f + look, center.y - h / 2), Size(130f, h))
    if (open > 0.6f) drawCircle(Color.White, 25f, Offset(center.x - 30f + look, center.y - 32f))
}

private fun DrawScope.smile() = curve(285f, 474f, 364f, 556f, 443f, 474f)

private fun DrawScope.curve(x1: Float, y1: Float, cx: Float, cy: Float, x2: Float, y2: Float) =
    drawPath(
        Path().apply {
            moveTo(x1, y1)
            quadraticTo(cx, cy, x2, y2)
        },
        Brand500,
        style = Stroke(width = 27f, cap = StrokeCap.Round, join = StrokeJoin.Round),
    )
