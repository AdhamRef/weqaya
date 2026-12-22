package com.weqaya.protect.ui.home

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.res.vectorResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.components.TileShape
import com.weqaya.protect.ui.components.arabic
import com.weqaya.protect.ui.components.softShadow
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Gold50
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink300
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.vpn.OemPowerManager.Vendor

/** Everything one page needs: why, what the next screen looks like, where to tap. */
class StepGuide(
    val title: Int,
    val why: Int,
    val taps: List<Int>,
    val button: Int,
    val note: Int? = null,
    val picture: @Composable (host: String) -> Unit,
)

fun guideFor(step: StepId, guard: GuardStep, vendor: Vendor): StepGuide = when (step) {
    StepId.Battery -> StepGuide(
        step.title, step.sub, listOf(R.string.tap_battery), R.string.open_battery,
    ) {
        Screen {
            Dialog(R.string.mock_battery_title, R.string.mock_battery_body, R.string.mock_allow, R.string.mock_deny, tap = 1)
        }
    }

    StepId.Admin -> StepGuide(
        step.title, step.sub, listOf(R.string.tap_admin), R.string.open_admin, R.string.admin_way_out,
    ) {
        Screen(R.string.mock_admin_title) {
            AppLine(null)
            Bars()
            ButtonRow(R.string.mock_activate, tap = 1)
        }
    }

    StepId.Vendor -> when (vendor) {
        Vendor.SAMSUNG -> StepGuide(
            R.string.vendor_title_samsung, R.string.vendor_why_samsung,
            listOf(R.string.tap_samsung_1, R.string.tap_samsung_2, R.string.tap_samsung_3),
            R.string.open_vendor, R.string.vendor_note,
        ) {
            Screen(R.string.mock_battery) {
                Line(R.string.mock_samsung_limits, tap = 1)
                Line(R.string.mock_samsung_never, tap = 2)
                AppLine(tap = 3, trailing = Icons.Rounded.Add)
            }
        }
        Vendor.HUAWEI -> StepGuide(
            step.title, step.sub, listOf(R.string.tap_huawei_1, R.string.tap_huawei_2),
            R.string.open_vendor, R.string.vendor_note,
        ) {
            Screen(R.string.mock_huawei) {
                AppLine(tap = 1, switch = Switch.Off)
                Dialog(R.string.mock_huawei_manual, R.string.mock_huawei_three, R.string.mock_agree, null, tap = 2)
            }
        }
        else -> StepGuide(
            step.title, step.sub, listOf(R.string.tap_autostart),
            R.string.open_vendor, R.string.vendor_note,
        ) {
            Screen(R.string.mock_autostart) {
                Ghost()
                AppLine(tap = 1, switch = Switch.On)
                Ghost()
            }
        }
    }

    StepId.AlwaysOn -> StepGuide(
        step.title, step.sub, listOf(R.string.tap_always_1, R.string.tap_always_2),
        R.string.open_always_on, R.string.always_on_lockdown,
    ) {
        Screen(R.string.mock_vpn) {
            AppLine(tap = 1, trailing = Icons.Rounded.Settings)
            Line(R.string.mock_always_on, tap = 2, switch = Switch.On)
            Line(R.string.mock_lockdown, switch = Switch.Off)
        }
    }

    StepId.Guard -> when (guard) {
        GuardStep.TrySwitch -> StepGuide(
            R.string.guard_try_title, R.string.guard_try_why,
            listOf(R.string.tap_try_1, R.string.tap_try_2), R.string.open_usage,
        ) {
            Screen(R.string.mock_usage) {
                AppLine(null)
                Line(R.string.mock_usage_switch, tap = 1, switch = Switch.Grey)
                Dialog(R.string.mock_restricted, null, R.string.mock_ok, null, tap = 2)
            }
        }
        GuardStep.AllowRestricted -> StepGuide(
            R.string.guard_allow_title, R.string.guard_allow_why,
            listOf(R.string.tap_allow_1, R.string.tap_allow_2), R.string.open_app_info,
        ) {
            Screen(R.string.mock_app_info, menuTap = 1) {
                Menu(R.string.mock_allow_restricted, tap = 2)
                AppLine(null)
                Ghost()
            }
        }
        GuardStep.Overlay, GuardStep.Done -> StepGuide(
            R.string.guard_overlay_title, R.string.guard_overlay_why,
            listOf(R.string.tap_pick_app, R.string.tap_switch_on), R.string.open_overlay,
        ) {
            Screen(R.string.mock_overlay) {
                AppLine(tap = 1)
                Line(R.string.mock_overlay_switch, tap = 2, switch = Switch.On)
            }
        }
        GuardStep.UsageAccess -> StepGuide(
            R.string.guard_usage_title, R.string.guard_usage_why,
            listOf(R.string.tap_pick_app, R.string.tap_switch_on), R.string.open_usage,
        ) {
            Screen(R.string.mock_usage) {
                AppLine(tap = 1)
                Line(R.string.mock_usage_switch, tap = 2, switch = Switch.On)
            }
        }
    }

    StepId.Dns -> StepGuide(
        step.title, step.sub, listOf(R.string.tap_dns_1, R.string.tap_dns_2, R.string.tap_dns_3),
        R.string.open_dns,
    ) { host ->
        Screen(R.string.mock_network) {
            Line(R.string.mock_private_dns, tap = 1)
            Line(R.string.mock_hostname, tap = 2, radio = true)
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    host,
                    style = MaterialTheme.typography.labelMedium.copy(textDirection = TextDirection.Ltr),
                    color = Brand800,
                    modifier = Modifier.weight(1f).clip(TileShape).border(BorderStroke(1.5.dp, Brand500), TileShape).padding(12.dp),
                )
                Spacer(Modifier.width(10.dp))
                Tap(3) { MockButton(R.string.mock_save) }
            }
        }
    }
}

/* ── A small, honest drawing of Android's settings ─────────────────────
   Not a control and not a screenshot: makers restyle these pages, so it keeps
   only what they share, and marks in gold the one thing to touch. Hidden from
   TalkBack; the numbered lines under it say the same. */

private enum class Switch { On, Off, Grey }

@Composable
private fun Screen(title: Int? = null, menuTap: Int? = null, content: @Composable ColumnScope.() -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .softShadow(CardShape, 8.dp)
            .clip(CardShape)
            .background(Surface)
            .border(BorderStroke(6.dp, Ink200), CardShape)
            .padding(18.dp)
            .clearAndSetSemantics { },
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (title != null) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, null, tint = Ink500, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(10.dp))
                Text(
                    stringResource(title),
                    style = MaterialTheme.typography.titleMedium,
                    color = Ink600,
                    modifier = Modifier.weight(1f),
                )
                if (menuTap != null) {
                    Tap(menuTap, small = true) {
                        Icon(Icons.Rounded.MoreVert, null, tint = Brand800, modifier = Modifier.padding(6.dp).size(24.dp))
                    }
                }
            }
        }
        content()
    }
}

/** A gold ring with a number: touch here, in this order. */
@Composable
private fun Tap(number: Int?, modifier: Modifier = Modifier, small: Boolean = false, content: @Composable () -> Unit) {
    if (number == null) {
        Box(modifier) { content() }
        return
    }
    val pulse by rememberInfiniteTransition(label = "tap").animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1_400), RepeatMode.Restart),
        label = "pulse",
    )
    Box(modifier) {
        Box(
            Modifier
                .drawBehind {
                    val grow = 7.dp.toPx() * pulse
                    drawRoundRect(
                        Gold400.copy(alpha = 0.55f * (1f - pulse)),
                        topLeft = Offset(-grow, -grow),
                        size = Size(size.width + 2 * grow, size.height + 2 * grow),
                        cornerRadius = CornerRadius(14.dp.toPx() + grow),
                        style = Stroke(2.dp.toPx()),
                    )
                }
                .clip(TileShape)
                .background(Gold50)
                .border(BorderStroke(2.dp, Gold400), TileShape),
        ) { content() }
        // Further out on a small target, so the number never hides the icon.
        val out = if (small) (-17).dp else (-9).dp
        TapBadge(number, Modifier.align(Alignment.TopStart).offset(x = out, y = if (small) (-13).dp else out))
    }
}

@Composable
fun TapBadge(number: Int, modifier: Modifier = Modifier) {
    Box(modifier.size(26.dp).clip(CircleShape).background(Gold400), contentAlignment = Alignment.Center) {
        Text(number.arabic(), style = MaterialTheme.typography.labelMedium, color = Brand800)
    }
}

@Composable
private fun AppLine(tap: Int? = null, trailing: ImageVector? = null, switch: Switch? = null) {
    // The gear and the plus are the target; otherwise the whole row is.
    val rowTap = tap.takeIf { trailing == null }
    Tap(rowTap, Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth().padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(34.dp).clip(CircleShape).background(Brand500), contentAlignment = Alignment.Center) {
                Icon(
                    rememberVectorPainter(ImageVector.vectorResource(R.drawable.ic_shield)),
                    null,
                    tint = Color.White,
                    modifier = Modifier.size(20.dp),
                )
            }
            Spacer(Modifier.width(12.dp))
            Text("Weekaya", style = MaterialTheme.typography.titleMedium, color = Brand800, modifier = Modifier.weight(1f))
            if (switch != null) MockSwitch(switch)
            if (trailing != null) {
                Tap(tap, small = true) { Icon(trailing, null, tint = Brand800, modifier = Modifier.padding(6.dp).size(24.dp)) }
            }
        }
    }
}

@Composable
private fun Line(title: Int, tap: Int? = null, switch: Switch? = null, radio: Boolean = false) {
    Tap(tap, Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth().heightIn(min = 46.dp).padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            if (radio) {
                Box(Modifier.size(20.dp).clip(CircleShape).border(BorderStroke(2.dp, Brand500), CircleShape), contentAlignment = Alignment.Center) {
                    Box(Modifier.size(10.dp).clip(CircleShape).background(Brand500))
                }
                Spacer(Modifier.width(10.dp))
            }
            Text(
                stringResource(title),
                style = MaterialTheme.typography.bodyMedium,
                color = if (switch == Switch.Grey) Ink500 else Brand800,
                modifier = Modifier.weight(1f),
            )
            if (switch != null) MockSwitch(switch)
        }
    }
}

@Composable
private fun MockSwitch(state: Switch) {
    val on = state == Switch.On
    Box(
        Modifier.width(42.dp).clip(PillShape).background(
            when (state) {
                Switch.On -> Brand500
                Switch.Off -> Ink300
                Switch.Grey -> Ink200
            },
        ).padding(3.dp),
        contentAlignment = if (on) Alignment.CenterEnd else Alignment.CenterStart,
    ) { Box(Modifier.size(18.dp).clip(CircleShape).background(Color.White)) }
}

@Composable
private fun MockButton(label: Int) = Text(
    stringResource(label),
    style = MaterialTheme.typography.labelLarge,
    color = Brand500,
    maxLines = 1,
    overflow = TextOverflow.Ellipsis,
    modifier = Modifier.padding(horizontal = 20.dp, vertical = 8.dp),
)

@Composable
private fun ButtonRow(label: Int, tap: Int, other: Int? = null) {
    Row(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (other != null) {
            Text(stringResource(other), style = MaterialTheme.typography.labelMedium, color = Ink500, modifier = Modifier.padding(8.dp))
        }
        Tap(tap) { MockButton(label) }
    }
}

@Composable
private fun Dialog(title: Int, body: Int?, ok: Int, cancel: Int?, tap: Int) {
    Column(Modifier.fillMaxWidth().clip(ControlShape).background(Ink100).padding(14.dp)) {
        Text(stringResource(title), style = MaterialTheme.typography.titleMedium, color = Brand800)
        if (body != null) Text(stringResource(body), style = MaterialTheme.typography.bodySmall, color = Ink600)
        Spacer(Modifier.padding(top = 10.dp))
        ButtonRow(ok, tap, cancel)
    }
}

/** The ⋮ menu, hanging from the end of the title bar. */
@Composable
private fun Menu(item: Int, tap: Int) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
        Tap(tap) {
            Text(
                stringResource(item),
                style = MaterialTheme.typography.titleMedium,
                color = Brand800,
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
            )
        }
    }
}

/** Some other app's row: there to be scrolled past. */
@Composable
private fun Ghost() {
    Row(Modifier.fillMaxWidth().padding(horizontal = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(28.dp).clip(CircleShape).background(Ink200))
        Spacer(Modifier.width(12.dp))
        Box(Modifier.width(96.dp).clip(PillShape).background(Ink200).padding(vertical = 5.dp))
    }
}

@Composable
private fun Bars() = Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
    listOf(1f, 0.7f).forEach {
        Box(Modifier.fillMaxWidth(it).clip(PillShape).background(Ink200).padding(vertical = 4.dp))
    }
}
