package com.weqaya.protect.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Teal400
import com.weqaya.protect.util.cheer
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

private class Piece(random: Random) {
    /** Mostly upwards, spread to both sides. */
    val angle = (-PI / 2 + (random.nextDouble() - 0.5) * PI * 1.1).toFloat()
    val speed = 0.55f + random.nextFloat() * 0.45f
    val spin = (random.nextFloat() - 0.5f) * 900f
    val width = 5f + random.nextFloat() * 4f
    val color = listOf(Mint300, Teal400, Gold400, Color.White, Color(0xFFFF9D9D)).random(random)
}

/**
 * A small burst from the middle and a light buzz, once per [burst]: something good was just
 * done. 0 is nothing yet. Short and quiet on purpose, and gone where animations are off.
 */
@Composable
fun Confetti(burst: Int, modifier: Modifier = Modifier) {
    val view = LocalView.current
    val time = remember { Animatable(1f) }
    val pieces = remember(burst) { Random(burst).let { r -> List(34) { Piece(r) } } }
    LaunchedEffect(burst) {
        if (burst == 0) return@LaunchedEffect
        view.cheer()
        time.snapTo(0f)
        time.animateTo(1f, tween(1_700, easing = LinearEasing))
    }
    Canvas(modifier) {
        val t = time.value
        if (t >= 1f) return@Canvas
        val reach = 190.dp.toPx()
        val fall = 260.dp.toPx()
        pieces.forEach { p ->
            val out = reach * p.speed * (1f - (1f - t) * (1f - t))
            val at = center + Offset(cos(p.angle) * out, sin(p.angle) * out + fall * t * t)
            val size = Size(p.width.dp.toPx(), p.width.dp.toPx() * 0.55f)
            rotate(p.spin * t, at) {
                drawRoundRect(
                    p.color.copy(alpha = ((1f - t) * 2.2f).coerceAtMost(1f)),
                    Offset(at.x - size.width / 2, at.y - size.height / 2),
                    size,
                    CornerRadius(2.dp.toPx()),
                )
            }
        }
    }
}
