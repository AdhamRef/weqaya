package com.weqaya.protect.ui.home

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.pressable
import com.weqaya.protect.ui.components.softShadow
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand700
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Mint100
import com.weqaya.protect.ui.theme.Mint200
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.Teal600
import com.weqaya.protect.ui.theme.Teal700
import com.weqaya.protect.ui.volunteer.WAYS
import com.weqaya.protect.ui.volunteer.Way

/**
 * The invitation to volunteer: a quiet night with a mosque and one window lit. The same
 * picture and words as the website's volunteer-section.tsx. Tapping a way to help opens
 * the form with it picked.
 */
@Composable
fun VolunteerCard(onVolunteer: (String?) -> Unit) {
    Column(Modifier.fillMaxWidth().softShadow(CardShape).clip(CardShape).background(Surface)) {
        Column(Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Night, Brand700)))) {
            Column(Modifier.padding(horizontal = 22.dp).padding(top = 26.dp)) {
                Text(
                    buildAnnotatedString {
                        append(stringResource(R.string.volunteer_headline))
                        append(" ")
                        withStyle(SpanStyle(color = Mint300)) { append(stringResource(R.string.volunteer_headline_end)) }
                    },
                    style = MaterialTheme.typography.headlineMedium,
                    color = Color.White,
                    modifier = Modifier.semantics { heading() },
                )
                Spacer(Modifier.height(8.dp))
                Text(stringResource(R.string.volunteer_body), style = MaterialTheme.typography.bodyLarge, color = Brand100)
                Spacer(Modifier.height(4.dp))
                Text(stringResource(R.string.volunteer_hour), style = MaterialTheme.typography.titleMedium, color = Mint300)
            }
            Spacer(Modifier.height(12.dp))
            NightStreet(Modifier.fillMaxWidth().aspectRatio(STREET.width / STREET.height))
        }

        Column(Modifier.padding(horizontal = 18.dp, vertical = 20.dp)) {
            Text(stringResource(R.string.volunteer_ayah), style = MaterialTheme.typography.titleLarge, color = Brand800)
            Text(stringResource(R.string.volunteer_ayah_ref), style = MaterialTheme.typography.labelMedium, color = Teal600)
            Spacer(Modifier.height(18.dp))
            Text(stringResource(R.string.volunteer_hand), style = MaterialTheme.typography.titleMedium, color = Brand800)
            Spacer(Modifier.height(10.dp))
            // Large letters need the full width.
            val across = if (LocalDensity.current.fontScale > 1.2f) 1 else 2
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                WAYS.chunked(across).forEach { row ->
                    Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        row.forEach { WayTile(it, Modifier.weight(1f).fillMaxHeight()) { onVolunteer(it.value) } }
                    }
                }
            }
            Spacer(Modifier.height(18.dp))
            GradientButton(stringResource(R.string.volunteer_action), { onVolunteer(null) })
        }
    }
}

private val TileShape = RoundedCornerShape(18.dp)

@Composable
private fun WayTile(way: Way, modifier: Modifier, onClick: () -> Unit) {
    Row(
        modifier
            .pressable(onClick = onClick)
            .clip(TileShape)
            .background(Mint50)
            .border(1.dp, Mint100, TileShape)
            .heightIn(min = 62.dp)
            .padding(horizontal = 11.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(36.dp).clip(RoundedCornerShape(12.dp)).background(Surface), contentAlignment = Alignment.Center) {
            Icon(way.icon, contentDescription = null, tint = Mint700, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.width(9.dp))
        Text(stringResource(way.title), style = MaterialTheme.typography.labelLarge, color = Brand800, modifier = Modifier.weight(1f))
    }
}

/** --color-brand-950: the sky above the street. */
private val Night = Color(0xFF0C1523)

/** The picture's own measure; everything below is drawn in it, then sized to the card. */
private val STREET = Size(350f, 132f)

/** Roofs, a dome and two minarets, far away. */
private const val FAR =
    "M0 132V74H46V132ZM248 132V66H292V132Z" +
        "M128 132V66Q125 40 162 24Q199 40 196 66V132ZM160.5 10H163.5V28H160.5Z" +
        "M206 132V40H203V35H206V22L212 8L218 22V35H221V40H218V132Z" +
        "M108 132V52H105V48H108V36L113 24L118 36V48H121V52H118V132Z"

/** A house: where it starts, how wide, how tall, its windows across. */
private class House(val x: Float, val w: Float, val h: Float, val across: Int)

private val NEAR = listOf(House(0f, 74f, 52f, 3), House(74f, 64f, 76f, 3), House(138f, 92f, 44f, 4), House(230f, 56f, 62f, 2), House(286f, 64f, 86f, 3))

/** The one still awake: the second house, second row, middle window. */
private const val AWAKE_HOUSE = 1
private const val AWAKE_WINDOW = 4

/** x, y, size: above the roofs, clear of the words. */
private val STARS = listOf(
    14f to 30f, 38f to 12f, 66f to 34f, 88f to 8f, 126f to 14f, 146f to 6f, 186f to 12f, 238f to 22f, 256f to 6f, 274f to 34f, 304f to 14f, 326f to 28f, 340f to 5f,
)

/** One light still on. Decoration: the words above say it all. */
@Composable
private fun NightStreet(modifier: Modifier) {
    // Stands still when the phone's animations are off.
    val lamp by rememberInfiniteTransition(label = "lamp").animateFloat(
        initialValue = 1f,
        targetValue = 0.55f,
        animationSpec = infiniteRepeatable(tween(2_500), RepeatMode.Reverse),
        label = "lamp",
    )
    val far = remember { PathParser().parsePathString(FAR).toPath() }
    val pane = remember { PathParser().parsePathString("M0 13V5Q5 -2 10 5V13Z").toPath() }
    Canvas(modifier) {
        scale(size.width / STREET.width, pivot = Offset.Zero) {
            STARS.forEachIndexed { i, (x, y) -> drawCircle(Color.White.copy(alpha = if (i % 3 == 0) 0.75f else 0.4f), if (i % 3 == 0) 0.9f else 0.6f, Offset(x, y)) }
            drawPath(far, Teal700)
            NEAR.forEachIndexed { h, house ->
                val top = STREET.height - house.h
                drawRect(Night, Offset(house.x, top), Size(house.w + 0.5f, house.h))
                if (house.h > 60) drawRect(Night, Offset(house.x + house.w - 24, top - 7), Size(13f, 8f))
                val rows = ((house.h - 8) / 22).toInt()
                for (i in 0 until rows * house.across) {
                    val at = Offset(
                        house.x + house.w / house.across * (i % house.across + 0.5f) - 5,
                        top + 11 + i / house.across * 22,
                    )
                    val awake = h == AWAKE_HOUSE && i == AWAKE_WINDOW
                    if (awake) {
                        val center = at + Offset(5f, 6f)
                        drawCircle(Brush.radialGradient(listOf(Mint200.copy(alpha = 0.55f * lamp), Color.Transparent), center, 44f), 44f, center)
                    }
                    translate(at.x, at.y) { drawPath(pane, if (awake) Mint200 else Color.White.copy(alpha = 0.09f)) }
                }
            }
        }
    }
}
