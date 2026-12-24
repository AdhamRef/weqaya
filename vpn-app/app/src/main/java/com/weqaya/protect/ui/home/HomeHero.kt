package com.weqaya.protect.ui.home

import androidx.compose.animation.Crossfade
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.res.vectorResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.ui.components.ButtonTone
import com.weqaya.protect.ui.components.Confetti
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.StatusPill
import com.weqaya.protect.ui.components.starPattern
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand700
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Mint200
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Teal600
import com.weqaya.protect.util.formatSince
import com.weqaya.protect.util.rememberOnResume
import kotlinx.coroutines.delay

/**
 * The answer, in one glance: a face, a sentence, and — only when something needs
 * doing — a button.
 *
 * The state is carried by expression, words, colour and motion together, never by
 * colour alone: "is my family protected?" isn't a question to squint at.
 */
@Composable
fun HomeHero(state: HomeUiState, actions: HomeActions) {
    // Tapped, the shield says something kind in place of the line under the title.
    var kind by remember { mutableStateOf<Int?>(null) }
    var said by remember { mutableIntStateOf(0) }
    LaunchedEffect(said) {
        if (kind == null) return@LaunchedEffect
        delay(4_000)
        kind = null
    }
    LaunchedEffect(state.protection) { kind = null }

    // Cheered only when they turned it on themselves, not each time it comes back alone.
    var asked by rememberSaveable { mutableStateOf(false) }
    var burst by remember { mutableIntStateOf(0) }
    LaunchedEffect(state.isOn) {
        if (state.isOn && asked) {
            asked = false
            burst++
        }
    }
    val top by animateColorAsState(if (state.isOn) Brand900 else Brand700, tween(700), label = "hero-top")
    val bottom by animateColorAsState(if (state.isOn) Teal600 else Brand500, tween(700), label = "hero-bottom")

    Column(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(bottomStart = 36.dp, bottomEnd = 36.dp))
            .background(Brush.verticalGradient(listOf(top, bottom)))
            .starPattern(Color.White.copy(alpha = 0.10f))
            .statusBarsPadding()
            .padding(horizontal = 20.dp)
            .padding(top = 6.dp, bottom = 22.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        TopLine(state.account?.name.orEmpty(), actions.onHelp)
        Spacer(Modifier.height(6.dp))
        // On, but another setting is answering instead: the face must not say "safe".
        // Another of their own protections still blocks, but not what this one does: on a
        // committed phone that's a way around it, so it isn't "safe" either.
        val other = state.isOn && state.dnsBypassProfile != null && state.locked
        val bypassed = state.isOn && state.dnsBypass != null && (state.dnsBypassProfile == null || other)
        val face = if (bypassed) ProtectionState.Failed(StopReason.Error) else state.protection
        Box(contentAlignment = Alignment.Center) {
            HaloMascot(face) {
                val lines = when (face) {
                    is ProtectionState.On -> KIND_ON
                    is ProtectionState.Off -> KIND_OFF
                    else -> return@HaloMascot
                }
                kind = lines[said % lines.size]
                said++
            }
            Confetti(burst, Modifier.matchParentSize())
        }
        Spacer(Modifier.height(10.dp))

        Column(
            // Spoken when it changes: the tap that turns protection on has no
            // other result a screen-reader user could notice.
            Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                stringResource(
                    if (other) R.string.home_status_other else if (bypassed) R.string.home_status_bypassed else when (state.protection) {
                        is ProtectionState.On -> R.string.home_status_on
                        is ProtectionState.Connecting -> R.string.home_status_connecting
                        is ProtectionState.Failed -> R.string.home_status_failed
                        else -> R.string.home_status_off
                    },
                ),
                style = MaterialTheme.typography.headlineLarge,
                color = Color.White,
                textAlign = TextAlign.Center,
                modifier = Modifier.semantics { heading() },
            )
            val hint = kind ?: if (other) R.string.home_hint_other else if (bypassed) R.string.home_hint_bypassed else when (state.protection) {
                is ProtectionState.On -> R.string.home_hint_on
                is ProtectionState.Connecting -> R.string.home_hint_connecting
                is ProtectionState.Failed -> R.string.home_hint_failed
                else -> R.string.home_hint_off
            }
            Crossfade(hint, animationSpec = tween(260), label = "hint") {
                Text(
                    stringResource(it),
                    style = MaterialTheme.typography.bodyLarge,
                    color = if (it == kind) Mint200 else Color.White.copy(alpha = 0.86f),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }

        (state.protection as? ProtectionState.On)?.takeIf { !bypassed }?.let {
            Spacer(Modifier.height(14.dp))
            // "Locked" only once the ways out in Settings are closed too.
            Facts(since = it.since, locked = state.locked && !state.exposed)
        }

        if (state.hasProfile) {
            when {
                // Committed and running: no off switch.
                state.isOn && state.locked -> Unit
                state.isOn -> {
                    Spacer(Modifier.height(10.dp))
                    QuietButton(
                        stringResource(R.string.home_disable),
                        actions.onDisable,
                        color = Color.White.copy(alpha = 0.86f),
                    )
                }
                else -> {
                    Spacer(Modifier.height(22.dp))
                    GradientButton(
                        text = stringResource(if (state.hasFailed) R.string.home_retry else R.string.home_enable),
                        onClick = {
                            asked = true
                            actions.onEnable()
                        },
                        loading = state.protection is ProtectionState.Connecting,
                        tone = ButtonTone.OnDark,
                        icon = ImageVector.vectorResource(R.drawable.ic_shield),
                    )
                }
            }
        }
    }
}

@Composable
private fun TopLine(name: String, onHelp: () -> Unit) {
    var greeting by remember { mutableStateOf(Greeting.now()) }
    rememberOnResume { greeting = Greeting.now() }
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f).semantics(mergeDescendants = true) {}) {
            val hello = stringResource(greeting.hello)
            Text(
                if (name.isNotBlank()) stringResource(R.string.home_greeting, hello, name.trim().substringBefore(' ')) else hello,
                style = MaterialTheme.typography.titleLarge,
                color = Color.White,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(stringResource(greeting.dhikr), style = MaterialTheme.typography.bodyMedium, color = Mint200)
        }
        IconButton(onClick = onHelp) {
            Icon(
                Icons.AutoMirrored.Rounded.HelpOutline,
                contentDescription = stringResource(R.string.settings_faq),
                tint = Color.White.copy(alpha = 0.86f),
            )
        }
    }
}

/** What the shield says when tapped. Each line has to suit a young person and a parent. */
private val KIND_ON = listOf(R.string.kind_hello, R.string.kind_here, R.string.kind_step, R.string.kind_family, R.string.kind_proud)
private val KIND_OFF = listOf(R.string.kind_asleep, R.string.kind_wake)

/** Rings spread from the shield only while it's actually protecting. */
@Composable
private fun HaloMascot(protection: ProtectionState, onTap: () -> Unit) {
    val on = protection is ProtectionState.On
    val glow by animateColorAsState(
        when (protection) {
            is ProtectionState.On -> Mint300
            is ProtectionState.Failed -> Gold400
            else -> Color.White
        },
        tween(700),
        label = "glow",
    )
    val wave by rememberInfiniteTransition(label = "halo").animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(3600), RepeatMode.Restart),
        label = "wave",
    )
    Box(Modifier.size(156.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val max = size.minDimension / 2
            drawCircle(
                Brush.radialGradient(listOf(glow.copy(alpha = 0.34f), Color.Transparent), center, max),
                max,
            )
            if (on) {
                listOf(wave, (wave + 0.5f) % 1f).forEach { w ->
                    drawCircle(
                        glow.copy(alpha = 0.30f * (1f - w)),
                        radius = max * (0.62f + 0.38f * w),
                        style = androidx.compose.ui.graphics.drawscope.Stroke(1.5.dp.toPx()),
                    )
                }
            }
        }
        Mascot(
            when (protection) {
                is ProtectionState.On -> Mood.Wink
                is ProtectionState.Connecting -> Mood.Focus
                is ProtectionState.Failed -> Mood.Worried
                else -> Mood.Sleep
            },
            Modifier.height(112.dp),
            onTap,
        )
    }
}

/** "محمي منذ ٣ أيام" — refreshed on a slow tick. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Facts(since: Long, locked: Boolean) {
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(since) {
        while (true) {
            now = System.currentTimeMillis()
            delay(30_000)
        }
    }
    val bg = Color.White.copy(alpha = 0.14f)
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        StatusPill(stringResource(R.string.home_since, formatSince(now - since)), Icons.Rounded.Schedule, Color.White, bg)
        if (locked) StatusPill(stringResource(R.string.home_locked_pill), Icons.Rounded.Lock, Mint200, bg)
    }
}
