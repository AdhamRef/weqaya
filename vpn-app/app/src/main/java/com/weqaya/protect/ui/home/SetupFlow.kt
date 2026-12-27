package com.weqaya.protect.ui.home

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.TouchApp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.Confetti
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.SegmentedProgress
import com.weqaya.protect.ui.components.StepMarker
import com.weqaya.protect.ui.components.TileShape
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.arabic
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Gold50
import com.weqaya.protect.ui.theme.Gold800
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.ui.theme.Mint600
import kotlinx.coroutines.delay

/** Where the user is in the walk-through. A null [step] is the closing page. */
data class SetupFlow(
    val step: StepId?,
    /** They went to Settings for this step at least once. */
    val opened: Boolean = false,
    /** …and came back with it still off. */
    val missed: Boolean = false,
)

data class SetupActions(
    val onOpen: () -> Unit = {},
    val onConfirm: () -> Unit = {},
    val onNext: () -> Unit = {},
    val onClose: () -> Unit = {},
    /** From the closing page, back to whatever was skipped. */
    val onRestart: () -> Unit = {},
    /** Guard only: this phone won't let the switch be turned on. */
    val onGreyed: () -> Unit = {},
    /** Stuck: write to us, with the step already named. */
    val onHelp: (StepId) -> Unit = {},
)

/**
 * One step per page: a picture of the screen that's about to open with the exact
 * spots to tap, then one button that opens it. Coming back is noticed, ticked off
 * and followed by the next step, so nobody has to remember where they were.
 */
@Composable
fun SetupFlowScreen(state: HomeUiState, flow: SetupFlow, actions: SetupActions, confirmAlwaysOn: Boolean = false) {
    BackHandler(onBack = actions.onClose)
    val steps = state.steps()
    val index = steps.indexOfFirst { it.first == flow.step }
    val done = index >= 0 && steps[index].second

    // Let the tick be seen, then move on.
    val next by rememberUpdatedState(actions.onNext)
    LaunchedEffect(flow.step, done) {
        if (done) {
            delay(1_300)
            next()
        }
    }

    Column(Modifier.fillMaxSize().background(Canvas).statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(start = 8.dp, end = Gutter, top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = actions.onClose) {
                Icon(Icons.Rounded.Close, contentDescription = stringResource(R.string.action_close), tint = Brand800)
            }
            if (index >= 0) {
                SegmentedProgress(index, steps.size, Modifier.weight(1f))
                Spacer(Modifier.width(12.dp))
                Text(
                    stringResource(R.string.flow_count, (index + 1).arabic(), steps.size.arabic()),
                    style = MaterialTheme.typography.labelMedium,
                    color = Ink600,
                )
            }
        }
        AnimatedContent(
            // The guard is two trips to Settings, each its own page.
            targetState = Triple(flow.step, state.guardStep.takeIf { flow.step == StepId.Guard }, done),
            transitionSpec = {
                (fadeIn(tween(240)) + slideInHorizontally(tween(240)) { -it / 8 }) togetherWith fadeOut(tween(120))
            },
            modifier = Modifier.weight(1f),
            label = "step",
        ) { (step, guardStep, isDone) ->
            when {
                step == null -> Finish(state, actions)
                isDone -> StepDone(step)
                else -> StepPage(state, step, guardStep ?: GuardStep.UsageAccess, flow, actions, confirmAlwaysOn)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StepPage(
    state: HomeUiState,
    step: StepId,
    guardStep: GuardStep,
    flow: SetupFlow,
    actions: SetupActions,
    confirmAlwaysOn: Boolean,
) {
    val guide = guideFor(step, guardStep, state.vendor)
    // Settings no app can read back: ask, never assume.
    val ask = flow.opened && (step == StepId.Vendor || (step == StepId.AlwaysOn && confirmAlwaysOn))

    Column(Modifier.fillMaxSize()) {
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Gutter).padding(top = 14.dp, bottom = 20.dp),
        ) {
            if (step == StepId.Guard) {
                GuardProgress(guardStep)
            } else if (step.essential) {
                Text(stringResource(R.string.step_essential), style = MaterialTheme.typography.labelMedium, color = Gold800)
                Spacer(Modifier.height(4.dp))
            }
            Text(
                stringResource(guide.title),
                style = MaterialTheme.typography.headlineMedium,
                color = Brand800,
                modifier = Modifier.semantics { heading() },
            )
            Text(stringResource(guide.why), style = MaterialTheme.typography.bodyLarge, color = Ink600)
            Spacer(Modifier.height(18.dp))

            if (flow.missed && !ask) {
                Notice(
                    stringResource(R.string.flow_missed),
                    Icons.Rounded.TouchApp,
                    Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                    tone = NoticeTone.Next,
                )
                Spacer(Modifier.height(14.dp))
            }

            Text(stringResource(R.string.flow_you_see), style = MaterialTheme.typography.bodyMedium, color = Ink600)
            Spacer(Modifier.height(8.dp))
            guide.picture()
            Spacer(Modifier.height(22.dp))

            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                guide.taps.forEachIndexed { i, tap ->
                    Row(Modifier.semantics(mergeDescendants = true) {}) {
                        TapBadge(i + 1, Modifier.padding(top = 1.dp))
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(stringResource(tap.text), style = MaterialTheme.typography.titleMedium, color = Brand800)
                            tap.name?.let {
                                Spacer(Modifier.height(6.dp))
                                PhoneChip(phoneName(it))
                            }
                        }
                    }
                }
            }

            guide.note?.let { note ->
                Spacer(Modifier.height(18.dp))
                val names = guide.noteNames.map { isolated(phoneName(it)) }.toTypedArray()
                Text(stringResource(note, *names), style = MaterialTheme.typography.bodyMedium, color = Ink700)
            }
        }

        Column(Modifier.fillMaxWidth().padding(horizontal = Gutter).padding(top = 8.dp, bottom = 10.dp)) {
            // What it sees and that it can't be undone: always on screen before the
            // tap that grants it, never below the fold.
            if (step == StepId.Guard) {
                Row(Modifier.padding(bottom = 10.dp)) {
                    Icon(Icons.Rounded.Lock, contentDescription = null, tint = Ink600, modifier = Modifier.padding(top = 2.dp).size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(stringResource(R.string.guard_disclosure), style = MaterialTheme.typography.bodySmall, color = Ink700)
                }
            }
            if (ask) {
                GradientButton(stringResource(R.string.flow_confirm), actions.onConfirm)
                // Wraps to a second line rather than breaking a word on a small phone.
                FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    QuietButton(stringResource(R.string.flow_reopen), actions.onOpen)
                    QuietButton(stringResource(R.string.flow_help), { actions.onHelp(step) })
                    // Some phones have no such switch: nobody should have to say yes to move on.
                    QuietButton(
                        stringResource(if (step.essential) R.string.flow_later else R.string.flow_skip),
                        actions.onNext,
                        color = Ink600,
                    )
                }
            } else {
                GradientButton(stringResource(guide.button), actions.onOpen)
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    // Tried once and still open: a person to ask, not the same page again.
                    if (flow.missed) {
                        if (step == StepId.Guard) {
                            QuietButton(stringResource(R.string.guard_greyed), actions.onGreyed, Modifier.weight(1f))
                        } else {
                            QuietButton(stringResource(R.string.flow_help), { actions.onHelp(step) }, Modifier.weight(1f))
                        }
                    }
                    // Not offered up front on an essential step, only once it was tried: some
                    // phones can't do one, and nobody may be stuck on a page.
                    if (!step.essential || flow.missed) {
                        QuietButton(
                            stringResource(if (step.essential) R.string.flow_later else R.string.flow_skip),
                            actions.onNext,
                            Modifier.weight(1f),
                            color = Ink600,
                        )
                    }
                }
            }
        }
    }
}

/** A button's name exactly as the phone writes it, so it can be matched by eye. */
@Composable
private fun PhoneChip(name: String) = Text(
    name,
    style = MaterialTheme.typography.titleMedium.copy(textDirection = TextDirection.Content),
    color = Gold800,
    modifier = Modifier
        .clip(TileShape)
        .background(Gold50)
        .border(BorderStroke(1.5.dp, Gold400), TileShape)
        .padding(horizontal = 14.dp, vertical = 8.dp),
)

/** The guard's own trips, as small ticks: how many are left matters most here. */
@Composable
private fun GuardProgress(step: GuardStep) {
    val parts = listOf(GuardStep.UsageAccess, GuardStep.Overlay)
    val at = parts.indexOf(step).coerceAtLeast(0)
    Row(
        Modifier.fillMaxWidth().padding(bottom = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        parts.indices.forEach { StepMarker(it + 1, done = it < at, current = it == at, size = 26.dp) }
        Spacer(Modifier.width(2.dp))
        Text(
            stringResource(R.string.guard_part, (at + 1).arabic(), parts.size.arabic()),
            style = MaterialTheme.typography.labelMedium,
            color = Gold800,
            modifier = Modifier.weight(1f),
        )
    }
}

/** The shield, with a small burst around it as it appears. */
@Composable
private fun Cheering(mood: Mood, cheer: Boolean) = Box(contentAlignment = Alignment.Center) {
    Mascot(mood, Modifier.height(130.dp))
    Confetti(if (cheer) 1 else 0, Modifier.matchParentSize())
}

@Composable
private fun StepDone(step: StepId) {
    Column(
        Modifier.fillMaxSize().padding(32.dp).semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Assertive },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Cheering(Mood.Happy, cheer = true)
        Spacer(Modifier.height(20.dp))
        Text(stringResource(R.string.flow_done), style = MaterialTheme.typography.headlineMedium, color = Mint600)
        Text(stringResource(step.title), style = MaterialTheme.typography.bodyLarge, color = Ink600, textAlign = TextAlign.Center)
    }
}

/** What the phone is now safe from — read from the phone, so never overstated. */
@Composable
private fun Finish(state: HomeUiState, actions: SetupActions) {
    val steps = state.steps().toMap()
    val stays = listOf(StepId.Battery, StepId.Vendor, StepId.AlwaysOn).all { steps[it] != false }
    val results = buildList {
        if (BuildConfig.HARD_LOCK) {
            add(R.string.result_no_delete to state.adminActive)
            if (state.guardOffered) add(R.string.result_no_stop to state.guardEnabled)
        }
        add(R.string.result_stays to stays)
    }
    val all = steps.values.all { it }
    Column(Modifier.fillMaxSize().padding(horizontal = Gutter)) {
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Cheering(if (all) Mood.Happy else Mood.Focus, cheer = all)
            Spacer(Modifier.height(18.dp))
            Text(
                stringResource(if (all) R.string.finish_title else R.string.finish_partial_title),
                style = MaterialTheme.typography.headlineMedium,
                color = Brand800,
                textAlign = TextAlign.Center,
                modifier = Modifier.semantics { heading() },
            )
            if (!all) {
                Text(
                    stringResource(if (state.exposed) R.string.finish_exposed_body else R.string.finish_partial_body),
                    style = MaterialTheme.typography.bodyLarge,
                    color = Ink600,
                    textAlign = TextAlign.Center,
                )
            }
            Spacer(Modifier.height(22.dp))
            WeqayaCard {
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    results.forEach { (text, ok) ->
                        Row(
                            Modifier.fillMaxWidth().semantics(mergeDescendants = true) {},
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(
                                if (ok) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                                contentDescription = stringResource(if (ok) R.string.step_done else R.string.step_open),
                                tint = if (ok) Mint600 else Ink400,
                                modifier = Modifier.size(26.dp),
                            )
                            Spacer(Modifier.width(12.dp))
                            Text(
                                stringResource(text),
                                style = MaterialTheme.typography.titleMedium,
                                color = if (ok) Brand800 else Ink600,
                                modifier = Modifier.weight(1f),
                            )
                        }
                    }
                }
            }
        }
        if (all) {
            GradientButton(stringResource(R.string.finish_action), actions.onClose, Modifier.padding(bottom = 16.dp))
        } else {
            GradientButton(stringResource(R.string.finish_partial_action), actions.onRestart)
            QuietButton(stringResource(R.string.finish_action), actions.onClose, Modifier.fillMaxWidth().padding(bottom = 10.dp))
        }
    }
}
