package com.weqaya.protect.ui.home

import android.os.Build
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.AllInclusive
import androidx.compose.material.icons.rounded.BatteryChargingFull
import androidx.compose.material.icons.rounded.DeleteForever
import androidx.compose.material.icons.rounded.Dns
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.StepMarker
import com.weqaya.protect.ui.components.TileShape
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Gold200
import com.weqaya.protect.ui.theme.Gold50
import com.weqaya.protect.ui.theme.Gold800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.ui.theme.Mint600
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.vpn.OemPowerManager

/**
 * The layers that keep protection on, easiest first: a one-tap system prompt
 * earns the patience the longer steps need.
 */
enum class StepId(val title: Int, val sub: Int, val icon: ImageVector) {
    Battery(R.string.step_battery, R.string.step_battery_sub, Icons.Rounded.BatteryChargingFull),
    Vendor(R.string.step_vendor, R.string.step_vendor_sub, Icons.Rounded.RestartAlt),
    AlwaysOn(R.string.step_always_on, R.string.step_always_on_sub, Icons.Rounded.AllInclusive),
    Admin(R.string.step_admin, R.string.step_admin_sub, Icons.Rounded.DeleteForever),
    Guard(R.string.step_guard, R.string.step_guard_sub, Icons.Rounded.Security),
    Dns(R.string.step_dns, R.string.step_dns_sub, Icons.Rounded.Dns),
}

/** The steps this phone has, each with whether it's done. */
fun HomeUiState.steps(sdk: Int = Build.VERSION.SDK_INT): List<Pair<StepId, Boolean>> = buildList {
    add(StepId.Battery to batteryUnrestricted)
    add(StepId.Admin to adminActive)
    if (vendor != OemPowerManager.Vendor.OTHER) add(StepId.Vendor to vendorDone)
    // With Private DNS doing the work there's no tunnel to keep on.
    if (!nativeDns) add(StepId.AlwaysOn to alwaysOn)
    add(StepId.Guard to guardEnabled)
    // Only offered when the phone has the setting free to use.
    if (sdk >= Build.VERSION_CODES.P && dnsBypass == null) add(StepId.Dns to nativeDns)
}

/**
 * One next step, with one button. The full list is a tap away for whoever wants
 * it, but seven equal buttons at once was a reason to do none of them.
 */
@Composable
fun StrengthCard(state: HomeUiState, onStep: (StepId) -> Unit) {
    val steps = state.steps()
    // Protection itself is the first step, and this card only shows once it's on:
    // nobody starts from zero.
    val done = steps.count { it.second } + 1
    val total = steps.size + 1
    val next = steps.firstOrNull { !it.second }?.first
    var expanded by rememberSaveable { mutableStateOf(false) }

    WeqayaCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    stringResource(when {
                            next != null -> R.string.strength_title
                            // "Strongest" would be untrue while one tap can stop it.
                            state.locked -> R.string.strength_full
                            else -> R.string.strength_full_unlocked
                        },
                    ),
                    style = MaterialTheme.typography.titleLarge,
                    color = Brand800,
                )
                if (next != null || state.locked) {
                    Text(
                        if (next == null) stringResource(R.string.strength_full_sub)
                        else stringResource(R.string.strength_done, done, total),
                        style = MaterialTheme.typography.bodyMedium,
                        color = Ink600,
                    )
                }
            }
            if (next == null) Mascot(Mood.Happy, Modifier.height(56.dp)) else Ring(done, total)
        }

        if (next != null) {
            Spacer(Modifier.height(10.dp))
            Column(Modifier.fillMaxWidth().clip(ControlShape).background(Gold50).padding(16.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconTile(next.icon, tint = Gold800, background = Gold200)
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(stringResource(R.string.strength_next), style = MaterialTheme.typography.labelMedium, color = Gold800)
                        Text(stringResource(next.title), style = MaterialTheme.typography.titleLarge, color = Brand800)
                    }
                }
                Spacer(Modifier.height(8.dp))
                Text(stringResource(next.sub), style = MaterialTheme.typography.bodyMedium, color = Ink700)
                Spacer(Modifier.height(12.dp))
                GradientButton(stringResource(if (steps.any { it.second }) R.string.strength_continue else R.string.strength_start), { onStep(next) })
            }
            Spacer(Modifier.height(6.dp))
        }

        AnimatedVisibility(expanded) {
            Column(Modifier.padding(top = 6.dp)) {
                StepRow(1, stringResource(R.string.step_on), done = true, onClick = null)
                steps.forEachIndexed { i, (step, isDone) ->
                    StepRow(i + 2, stringResource(step.title), isDone, onClick = { onStep(step) }.takeIf { !isDone })
                }
            }
        }
        QuietButton(
            stringResource(if (expanded) R.string.strength_hide else R.string.strength_all),
            { expanded = !expanded },
            Modifier.fillMaxWidth(),
        )
    }
}

@Composable
private fun Ring(done: Int, total: Int) {
    Box(Modifier.size(48.dp), contentAlignment = Alignment.Center) {
        CircularProgressIndicator(
            progress = { done.toFloat() / total },
            modifier = Modifier.size(48.dp),
            color = Mint600,
            trackColor = Ink200,
            strokeWidth = 5.dp,
            strokeCap = StrokeCap.Round,
            gapSize = 0.dp,
        )
        // A picture only: the count is beside it, where large text has room.
        Icon(Icons.Rounded.Shield, contentDescription = null, tint = Mint600, modifier = Modifier.size(20.dp))
    }
}

@Composable
private fun StepRow(number: Int, title: String, done: Boolean, onClick: (() -> Unit)?) {
    val status = stringResource(if (done) R.string.step_done else R.string.step_open)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(TileShape)
            .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier)
            .semantics(mergeDescendants = true) { stateDescription = status }
            .heightIn(min = 52.dp)
            .padding(horizontal = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        StepMarker(number, done)
        Spacer(Modifier.width(12.dp))
        Text(
            title,
            style = MaterialTheme.typography.titleMedium,
            color = if (done) Mint700 else Brand800,
            modifier = Modifier.weight(1f),
        )
        if (onClick != null) {
            Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, contentDescription = null, tint = Ink500)
        }
    }
}
