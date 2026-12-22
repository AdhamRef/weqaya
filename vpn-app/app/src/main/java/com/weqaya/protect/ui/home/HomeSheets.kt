package com.weqaya.protect.ui.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Lock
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.components.StepMarker
import com.weqaya.protect.ui.components.TrustLines
import com.weqaya.protect.ui.theme.Brand200
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink50
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint700

/**
 * What the user is about to see, before they see it.
 *
 * Android's VPN dialog is the scariest sentence a normal user meets, and it's
 * where people give up. Showing it first, with the button to press, turns it from
 * a warning into a step. Also the prominent disclosure Google Play requires.
 */
@Composable
fun ConsentContent(locks: Boolean, onContinue: () -> Unit) {
    SheetTitle(stringResource(R.string.consent_title), stringResource(R.string.consent_body))

    // A picture of the system dialog, not a control: hidden from TalkBack.
    Column(
        Modifier
            .fillMaxWidth()
            .clip(ControlShape)
            .background(Ink50)
            .border(BorderStroke(1.dp, Ink200), ControlShape)
            .padding(18.dp)
            .clearAndSetSemantics { },
    ) {
        Text(stringResource(R.string.consent_sample_title), style = MaterialTheme.typography.titleMedium, color = Brand800)
        Spacer(Modifier.height(4.dp))
        // The line that makes people cancel. Better met here, explained.
        Text(stringResource(R.string.consent_sample_body), style = MaterialTheme.typography.bodySmall, color = Ink600)
        Spacer(Modifier.height(14.dp))
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.End),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                stringResource(R.string.consent_sample_cancel),
                style = MaterialTheme.typography.labelMedium,
                color = Ink600,
                modifier = Modifier.padding(horizontal = 14.dp),
            )
            Text(
                stringResource(R.string.consent_sample_ok),
                style = MaterialTheme.typography.labelLarge,
                color = Brand500,
                modifier = Modifier
                    .clip(PillShape)
                    .background(Color.White)
                    .border(BorderStroke(2.dp, Brand500), PillShape)
                    .padding(horizontal = 20.dp, vertical = 6.dp),
            )
        }
    }

    Spacer(Modifier.height(20.dp))
    TrustLines()
    Spacer(Modifier.height(18.dp))
    // Turning it on is also agreeing to the wait. Nobody should learn that later.
    if (locks) {
        Notice(stringResource(R.string.lock_disclosure), Icons.Rounded.Lock)
        Spacer(Modifier.height(18.dp))
    }
    GradientButton(stringResource(R.string.consent_action), onContinue)
}

/** Instructions for a system screen, then the button that opens it. */
@Composable
fun StepsContent(
    title: String,
    steps: String,
    onConfirm: () -> Unit,
    code: String? = null,
    /** For a setting we can't read back: asked on return, never assumed. */
    onDone: (() -> Unit)? = null,
) {
    var opened by rememberSaveable { mutableStateOf(false) }
    SheetTitle(title)
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        steps.lines().filter { it.isNotBlank() }.forEachIndexed { i, line ->
            Row(verticalAlignment = Alignment.Top) {
                StepMarker(i + 1, done = false, current = true)
                Spacer(Modifier.width(14.dp))
                // The copy numbers its own lines; the marker does that here.
                Text(
                    line.substringAfter(". "),
                    style = MaterialTheme.typography.bodyLarge,
                    color = Brand800,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
    if (code != null) {
        Spacer(Modifier.height(18.dp))
        Text(
            code,
            style = MaterialTheme.typography.titleMedium.copy(textDirection = TextDirection.Ltr),
            color = Brand800,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().clip(ControlShape).background(Brand50).padding(16.dp),
        )
    }
    Spacer(Modifier.height(24.dp))
    if (onDone != null && opened) {
        GradientButton(stringResource(R.string.step_confirm_yes), onDone)
        QuietButton(stringResource(R.string.step_confirm_again), onConfirm, Modifier.fillMaxWidth())
    } else {
        GradientButton(stringResource(R.string.action_open_settings), {
            opened = true
            onConfirm()
        })
    }
}

/**
 * The guard's setup as a numbered checklist with ONE button that always does the
 * next thing. The app reopens this after every trip to Settings, so the user
 * never has to remember where they were.
 */
@Composable
fun GuardContent(
    step: GuardStep,
    restricted: Boolean,
    onAction: () -> Unit,
    onSwitchWorks: () -> Unit,
    onAppInfo: () -> Unit,
) {
    val steps = buildList {
        if (restricted) {
            add(GuardStep.TrySwitch to R.string.guard_step_try)
            add(GuardStep.AllowRestricted to R.string.guard_step_allow)
        }
        add(GuardStep.UsageAccess to R.string.guard_step_usage)
        add(GuardStep.Overlay to R.string.guard_step_overlay)
    }

    SheetTitle(stringResource(R.string.guard_help_title), stringResource(R.string.guard_intro))
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        steps.forEachIndexed { i, (s, text) ->
            GuardStepRow(i + 1, stringResource(text), done = s.ordinal < step.ordinal, current = s == step)
        }
    }

    if (step == GuardStep.AllowRestricted) {
        Spacer(Modifier.height(12.dp))
        Text(stringResource(R.string.guard_step_allow_hint), style = MaterialTheme.typography.bodyMedium, color = Ink600)
    }

    // What the permissions are used for, before they're granted.
    Spacer(Modifier.height(16.dp))
    Notice(stringResource(R.string.guard_disclosure), Icons.Rounded.Info)
    Spacer(Modifier.height(10.dp))
    Notice(stringResource(R.string.guard_locked_note), Icons.Rounded.Lock, tone = NoticeTone.Good)

    Spacer(Modifier.height(20.dp))
    GradientButton(
        stringResource(
            when (step) {
                GuardStep.TrySwitch -> R.string.guard_btn_try
                GuardStep.AllowRestricted -> R.string.guard_btn_allow
                GuardStep.UsageAccess -> R.string.guard_btn_usage
                GuardStep.Overlay -> R.string.guard_btn_overlay
                GuardStep.Done -> R.string.action_close
            },
        ),
        onAction,
    )
    // Any switch can turn out greyed out on some ROMs: the way out is always one
    // tap away.
    if (step == GuardStep.AllowRestricted) {
        QuietButton(stringResource(R.string.guard_switch_works), onSwitchWorks, Modifier.fillMaxWidth())
    } else if (step != GuardStep.Done) {
        QuietButton(stringResource(R.string.guard_greyed), onAppInfo, Modifier.fillMaxWidth())
    }
}

@Composable
private fun GuardStepRow(number: Int, text: String, done: Boolean, current: Boolean) {
    Row(
        Modifier
            .fillMaxWidth()
            .clip(ControlShape)
            .background(
                when {
                    done -> Mint50
                    current -> Brand50
                    else -> Color.Transparent
                },
            )
            .border(BorderStroke(1.5.dp, if (current) Brand200 else Color.Transparent), ControlShape)
            .padding(14.dp),
        verticalAlignment = Alignment.Top,
    ) {
        StepMarker(number, done, current)
        Spacer(Modifier.width(12.dp))
        Text(
            text,
            style = if (current) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            color = when {
                done -> Mint700
                current -> Brand800
                else -> Ink600
            },
            modifier = Modifier.weight(1f),
        )
    }
}
