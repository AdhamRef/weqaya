package com.weqaya.protect.ui.home

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand700
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Gold200
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Gold50
import com.weqaya.protect.ui.theme.Gold800
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.volunteer.WAYS

/**
 * The invitation to volunteer: a street at night with one window lit. The same picture and
 * words as the website's volunteer-section.tsx. Tapping a way to help opens the form with
 * it picked.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun VolunteerCard(onVolunteer: (String?) -> Unit) {
    Column(Modifier.fillMaxWidth().clip(CardShape).background(Gold50)) {
        Column(Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Night, Brand700)))) {
            Column(Modifier.padding(horizontal = 22.dp).padding(top = 28.dp)) {
                Text(
                    stringResource(R.string.volunteer_headline),
                    style = MaterialTheme.typography.headlineLarge,
                    color = Color.White,
                    modifier = Modifier.semantics { heading() },
                )
                Spacer(Modifier.height(10.dp))
                Text(stringResource(R.string.volunteer_body), style = MaterialTheme.typography.bodyLarge, color = Brand100)
                Spacer(Modifier.height(4.dp))
                Text(stringResource(R.string.volunteer_hour), style = MaterialTheme.typography.titleMedium, color = Gold200)
            }
            Spacer(Modifier.height(14.dp))
            NightStreet(Modifier.fillMaxWidth().height(116.dp))
        }

        Column(Modifier.padding(horizontal = 20.dp, vertical = 22.dp)) {
            Text(stringResource(R.string.volunteer_ayah), style = MaterialTheme.typography.titleLarge, color = Brand800)
            Text(stringResource(R.string.volunteer_ayah_ref), style = MaterialTheme.typography.labelMedium, color = Gold800)
            Spacer(Modifier.height(20.dp))
            Text(stringResource(R.string.volunteer_hand), style = MaterialTheme.typography.titleMedium, color = Brand800)
            Spacer(Modifier.height(10.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                WAYS.dropLast(1).forEach { way ->
                    Row(
                        Modifier
                            .clip(PillShape)
                            .background(Surface)
                            .border(BorderStroke(1.dp, Gold200), PillShape)
                            .clickable(role = Role.Button) { onVolunteer(way.value) }
                            .heightIn(min = 48.dp)
                            .padding(horizontal = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(way.icon, contentDescription = null, tint = Gold800, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(stringResource(way.title), style = MaterialTheme.typography.labelLarge, color = Brand800)
                    }
                }
            }
            Spacer(Modifier.height(20.dp))
            GradientButton(stringResource(R.string.volunteer_action), { onVolunteer(null) })
        }
    }
}

/** --color-brand-950: the sky above the street. */
private val Night = Color(0xFF0C1523)

/** A house: where it starts, how wide and how tall, in parts of the picture; then its windows across. */
private class House(val x: Float, val w: Float, val h: Float, val across: Int)

private val FAR = listOf(
    House(-0.02f, 0.2f, 0.78f, 0), House(0.24f, 0.16f, 0.62f, 0), House(0.5f, 0.22f, 0.86f, 0), House(0.8f, 0.24f, 0.7f, 0),
)
private val NEAR = listOf(
    House(0f, 0.2f, 0.52f, 2), House(0.22f, 0.22f, 0.74f, 3), House(0.47f, 0.27f, 0.58f, 3), House(0.77f, 0.24f, 0.8f, 3),
)

/** Roofs and dark windows, and one light still on. Decoration: the words above say it all. */
@Composable
private fun NightStreet(modifier: Modifier) {
    // Stands still when the phone's animations are off.
    val lamp by rememberInfiniteTransition(label = "lamp").animateFloat(
        initialValue = 1f,
        targetValue = 0.55f,
        animationSpec = infiniteRepeatable(tween(2_500), RepeatMode.Reverse),
        label = "lamp",
    )
    Canvas(modifier) {
        FAR.forEach { drawHouse(it, Brand800) }
        NEAR.forEachIndexed { i, house ->
            drawHouse(house, Night)
            if (i % 2 == 0) {
                val roof = size.height * (1 - house.h)
                drawRoundRect(
                    Night,
                    Offset(size.width * (house.x + house.w) - 26.dp.toPx(), roof - 8.dp.toPx()),
                    Size(14.dp.toPx(), 10.dp.toPx()),
                    CornerRadius(2.dp.toPx()),
                )
            }
            val rows = ((size.height * house.h - 10.dp.toPx()) / 24.dp.toPx()).toInt()
            for (row in 0 until rows) for (col in 0 until house.across) {
                drawWindow(house, col, row, if (i == 1 && col == 1 && row == 1) lamp else null)
            }
        }
    }
}

private fun DrawScope.drawHouse(house: House, color: Color) =
    drawRect(color, Offset(size.width * house.x, size.height * (1 - house.h)), Size(size.width * house.w, size.height * house.h))

private fun DrawScope.drawWindow(house: House, col: Int, row: Int, light: Float?) {
    val pane = Size(11.dp.toPx(), 13.dp.toPx())
    val gap = size.width * house.w / house.across
    val at = Offset(
        size.width * house.x + gap * col + (gap - pane.width) / 2,
        size.height * (1 - house.h) + 11.dp.toPx() + row * 24.dp.toPx(),
    )
    if (light != null) {
        val center = at + Offset(pane.width / 2, pane.height / 2)
        val reach = 46.dp.toPx()
        drawCircle(
            Brush.radialGradient(listOf(Gold400.copy(alpha = 0.6f * light), Color.Transparent), center, reach),
            reach,
            center,
        )
    }
    drawRoundRect(
        if (light != null) Gold200 else Color.White.copy(alpha = 0.08f),
        at,
        pane,
        CornerRadius(2.dp.toPx()),
    )
}
