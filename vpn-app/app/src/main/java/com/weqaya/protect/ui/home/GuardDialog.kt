package com.weqaya.protect.ui.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Mint400
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint600

/**
 * The guard's setup as a numbered checklist with ONE button that always does
 * the next thing. The app reopens this after every trip to Settings, so the
 * user never has to remember where they were.
 */
@Composable
fun GuardDialog(
    step: GuardStep,
    restricted: Boolean,
    onAction: () -> Unit,
    onSwitchWorks: () -> Unit,
    onAppInfo: () -> Unit,
    onDismiss: () -> Unit,
) {
    val steps = buildList {
        if (restricted) {
            add(GuardStep.TrySwitch to stringResource(R.string.guard_step_try))
            add(GuardStep.AllowRestricted to stringResource(R.string.guard_step_allow))
        }
        add(GuardStep.UsageAccess to stringResource(R.string.guard_step_usage))
        add(GuardStep.Overlay to stringResource(R.string.guard_step_overlay))
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(stringResource(R.string.guard_help_title)) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Text(stringResource(R.string.guard_intro), style = MaterialTheme.typography.bodyMedium, color = Ink500)
                Spacer(Modifier.height(10.dp))
                // What the permissions are used for, before they're granted.
                Text(
                    stringResource(R.string.guard_disclosure),
                    style = MaterialTheme.typography.bodySmall,
                    color = Brand800,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(Brand50)
                        .padding(10.dp),
                )
                Spacer(Modifier.height(14.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    steps.forEachIndexed { i, (s, text) ->
                        GuardStepRow(
                            number = i + 1,
                            text = text,
                            done = s.ordinal < step.ordinal,
                            current = s == step,
                        )
                    }
                }

                if (step == GuardStep.AllowRestricted) {
                    Spacer(Modifier.height(10.dp))
                    Text(stringResource(R.string.guard_step_allow_hint), style = MaterialTheme.typography.bodySmall, color = Ink500)
                    TextButton(onClick = onSwitchWorks) { Text(stringResource(R.string.guard_switch_works)) }
                } else if (step != GuardStep.Done) {
                    // Any switch can turn out greyed out on some ROMs: the way
                    // out is always one tap away.
                    TextButton(onClick = onAppInfo) { Text(stringResource(R.string.guard_greyed)) }
                }

                Spacer(Modifier.height(4.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Lock, contentDescription = null, tint = Mint600, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(stringResource(R.string.guard_locked_note), style = MaterialTheme.typography.bodySmall, color = Mint600)
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onAction) {
                Text(
                    stringResource(
                        when (step) {
                            GuardStep.TrySwitch -> R.string.guard_btn_try
                            GuardStep.AllowRestricted -> R.string.guard_btn_allow
                            GuardStep.UsageAccess -> R.string.guard_btn_usage
                            GuardStep.Overlay -> R.string.guard_btn_overlay
                            GuardStep.Done -> R.string.action_close
                        },
                    ),
                    fontWeight = FontWeight.Bold,
                )
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text(stringResource(R.string.action_cancel), color = Ink500) }
        },
        containerColor = MaterialTheme.colorScheme.surface,
    )
}

@Composable
private fun GuardStepRow(number: Int, text: String, done: Boolean, current: Boolean) {
    val shape = RoundedCornerShape(14.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(
                when {
                    done -> Mint50
                    current -> Brand50
                    else -> Color.Transparent
                },
            )
            .border(BorderStroke(1.dp, if (current) Brand100 else Color.Transparent), shape)
            .padding(10.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Box(
            Modifier
                .size(26.dp)
                .clip(CircleShape)
                .background(
                    when {
                        done -> Mint400
                        current -> Brand500
                        else -> Ink100
                    },
                ),
            contentAlignment = Alignment.Center,
        ) {
            if (done) {
                Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
            } else {
                Text(
                    "$number",
                    style = MaterialTheme.typography.labelLarge,
                    color = if (current) Color.White else Ink400,
                )
            }
        }
        Spacer(Modifier.width(10.dp))
        Text(
            text,
            style = MaterialTheme.typography.bodyMedium.copy(
                fontWeight = if (current) FontWeight.Bold else FontWeight.Normal,
            ),
            color = when {
                done -> Mint600
                current -> Brand800
                else -> Ink500
            },
            modifier = Modifier.weight(1f),
        )
    }
}
