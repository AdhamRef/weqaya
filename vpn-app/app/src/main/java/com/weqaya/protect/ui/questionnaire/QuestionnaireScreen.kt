package com.weqaya.protect.ui.questionnaire

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DesktopWindows
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.LoadingDots
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.auroraBackground
import com.weqaya.protect.ui.login.PhoneField
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Mint100
import com.weqaya.protect.ui.theme.Mint600
import com.weqaya.protect.ui.theme.Teal50
import com.weqaya.protect.ui.theme.Teal400
import com.weqaya.protect.ui.theme.Teal500
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * The new-user assessment — the website's questionnaire, natively.
 *
 * Same questions, same order, same Arabic copy, same icons, and the same
 * audience-based recommendation pre-filling the protection choices. The only
 * deliberate differences are the two things that can't exist on a phone: the
 * router option (this app protects the device it runs on) and the redirect to
 * the web sign-up page — sign-up is the final step here instead.
 */
@Composable
fun QuestionnaireScreen(
    onSignedIn: () -> Unit,
    onSignIn: () -> Unit,
    onExit: () -> Unit,
    viewModel: QuestionnaireViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()
    val scroll = rememberScrollState()

    LaunchedEffect(state.signedIn) { if (state.signedIn) onSignedIn() }

    // Every new step starts at the top, never mid-scroll — matching the web.
    LaunchedEffect(state.step) { scroll.animateScrollTo(0) }

    // System back walks the steps, then leaves the questionnaire on step 0.
    BackHandler { if (viewModel.back()) onExit() }

    // Provisioning takes a few seconds; show what's happening rather than a
    // spinner on a dead form.
    if (state.loading) {
        ComputingScreen()
        return
    }

    Column(Modifier.fillMaxSize().auroraBackground()) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = { if (viewModel.back()) onExit() }) {
                Icon(
                    Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = stringResource(R.string.action_back),
                    tint = Ink500,
                )
            }
            Text(
                text = stringResource(
                    R.string.q_step_progress,
                    (state.step + 1).coerceAtMost(state.totalSteps),
                    state.totalSteps,
                ),
                style = MaterialTheme.typography.bodyMedium,
                color = Ink500,
            )
        }
        LinearProgressIndicator(
            progress = { (state.step + 1f) / state.totalSteps },
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
            color = MaterialTheme.colorScheme.primary,
        )

        Column(Modifier.weight(1f).verticalScroll(scroll).padding(24.dp)) {
            when (state.phase) {
                Phase.AUDIENCE -> {
                    StepHeader(
                        eyebrow = stringResource(R.string.q_eyebrow_audience),
                        title = stringResource(R.string.q_audience_title),
                        subtitle = stringResource(R.string.q_audience_subtitle),
                    )
                    val step = state.step
                    AUDIENCE_OPTIONS.forEachIndexed { i, o ->
                        if (o.separated && AUDIENCE_OPTIONS.getOrNull(i - 1)?.separated != true) {
                            GroupDivider(stringResource(R.string.q_group_others))
                        }
                        OptionCard(
                            option = o,
                            selected = state.audience == o.value,
                            multi = false,
                        ) {
                            viewModel.selectAudience(o.value)
                            // A gentle pause, then move on — the flow should feel
                            // effortless, not like submitting a form.
                            scope.launch {
                                delay(260)
                                viewModel.advanceFrom(step)
                            }
                        }
                    }
                }

                Phase.BLOCK -> {
                    StepHeader(
                        eyebrow = stringResource(R.string.q_eyebrow_block),
                        title = stringResource(R.string.q_block_title),
                        subtitle = stringResource(R.string.q_block_subtitle),
                    )
                    state.audience?.let { audience ->
                        RecommendationNotice(AUDIENCE_LABELS[audience] ?: audience)
                        Spacer(Modifier.height(16.dp))
                    }
                    BLOCK_OPTIONS.forEach { o ->
                        val locked = o.value == LOCKED_BLOCK
                        OptionCard(
                            option = o,
                            selected = locked || o.value in state.block,
                            multi = true,
                            locked = locked,
                        ) { viewModel.toggleBlock(o.value) }
                    }
                }

                Phase.APPS -> AppsStep(state, viewModel)

                Phase.BENEFICIARIES -> BeneficiariesStep(state, viewModel)

                Phase.SIGNUP -> {
                    StepHeader(
                        eyebrow = stringResource(R.string.q_eyebrow_signup),
                        title = stringResource(R.string.q_signup_title),
                        subtitle = stringResource(R.string.q_signup_subtitle),
                    )
                    SignupForm(state, viewModel)
                    Spacer(Modifier.height(8.dp))
                    // Someone who already has an account and only realises it
                    // here shouldn't have to walk all the way back out.
                    TextButton(
                        onClick = onSignIn,
                        enabled = !state.loading,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            stringResource(R.string.q_have_account),
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                }
            }

            state.errorRes?.let {
                Spacer(Modifier.height(12.dp))
                Text(
                    stringResource(it),
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        }

        Box(Modifier.fillMaxWidth().padding(24.dp)) {
            GradientButton(
                text = stringResource(if (state.isLastStep) R.string.q_create else R.string.q_next),
                onClick = viewModel::next,
                enabled = state.canProceed,
            )
        }
    }
}

/* ── Shared step furniture ─────────────────────────────────────────── */

@Composable
private fun StepHeader(eyebrow: String, title: String, subtitle: String) {
    Box(
        Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(Mint100)
            .padding(horizontal = 14.dp, vertical = 5.dp),
    ) {
        Text(eyebrow, style = MaterialTheme.typography.labelSmall, color = Mint600)
    }
    Spacer(Modifier.height(12.dp))
    Text(title, style = MaterialTheme.typography.headlineSmall, color = MaterialTheme.colorScheme.primary)
    Spacer(Modifier.height(6.dp))
    Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = Ink500)
    Spacer(Modifier.height(20.dp))
}

/** Splits the audience list into "for me / my family" and "for someone else". */
@Composable
private fun GroupDivider(text: String) {
    Row(
        Modifier.fillMaxWidth().padding(top = 14.dp, bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.weight(1f).height(1.dp).background(Ink200))
        Text(
            text,
            style = MaterialTheme.typography.labelSmall,
            color = Ink500,
            modifier = Modifier.padding(horizontal = 10.dp),
        )
        Box(Modifier.weight(1f).height(1.dp).background(Ink200))
    }
}

/**
 * The recommendation, made visible: we already picked a safe configuration for
 * whoever they're protecting, and we say so before they see the categories.
 */
@Composable
private fun RecommendationNotice(audienceLabel: String) {
    Row(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(Mint100)
            .padding(16.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Icon(Icons.Filled.VerifiedUser, contentDescription = null, tint = Mint600, modifier = Modifier.size(20.dp))
        Spacer(Modifier.size(10.dp))
        Text(
            stringResource(R.string.q_recommendation, audienceLabel),
            style = MaterialTheme.typography.bodyMedium,
            color = Brand800,
        )
    }
}

@Composable
private fun OptionCard(
    option: QOption,
    selected: Boolean,
    multi: Boolean,
    locked: Boolean = false,
    onClick: () -> Unit,
) {
    val shape = RoundedCornerShape(16.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .padding(vertical = 5.dp)
            .clip(shape)
            .background(if (selected) Teal50 else MaterialTheme.colorScheme.surface)
            .border(
                BorderStroke(if (selected) 2.dp else 1.5.dp, if (selected) Teal400 else Ink200),
                shape,
            )
            .clickable(enabled = !locked, onClick = onClick)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier
                .size(46.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(if (selected) Teal400 else Brand50),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                option.icon,
                contentDescription = null,
                tint = if (selected) Color.White else MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(24.dp),
            )
        }
        Spacer(Modifier.size(14.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(option.label, style = MaterialTheme.typography.bodyLarge, color = Brand800)
                if (locked) {
                    Spacer(Modifier.size(6.dp))
                    AlwaysOnPill()
                }
            }
            if (option.description.isNotBlank()) {
                Text(option.description, style = MaterialTheme.typography.bodySmall, color = Ink500)
            }
        }
        Spacer(Modifier.size(12.dp))
        val markShape = RoundedCornerShape(if (multi) 7.dp else 999.dp)
        Box(
            Modifier
                .size(24.dp)
                .clip(markShape)
                .background(if (selected) Teal400 else Color.Transparent)
                .border(BorderStroke(1.5.dp, if (selected) Teal400 else Ink200), markShape),
            contentAlignment = Alignment.Center,
        ) {
            if (locked) {
                Icon(Icons.Filled.Lock, contentDescription = null, tint = Color.White, modifier = Modifier.size(14.dp))
            } else if (selected) {
                Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
            }
        }
    }
}

/** "دائمًا مفعّل" — porn blocking can never be switched off, and says so. */
@Composable
private fun AlwaysOnPill() {
    Row(
        Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(Teal50)
            .padding(horizontal = 8.dp, vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Filled.Lock, contentDescription = null, tint = Teal500, modifier = Modifier.size(11.dp))
        Spacer(Modifier.size(3.dp))
        Text(stringResource(R.string.q_always_on), style = MaterialTheme.typography.labelSmall, color = Teal500)
    }
}

/* ── Apps: which apps to block + two simple protections ────────────── */

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AppsStep(state: QuestionnaireUiState, vm: QuestionnaireViewModel) {
    StepHeader(
        eyebrow = stringResource(R.string.q_eyebrow_apps),
        title = stringResource(R.string.q_apps_title),
        subtitle = stringResource(R.string.q_apps_subtitle),
    )

    // Apps common in Egypt first; the rest sit behind "show more". Anything
    // already selected stays visible, so a choice never disappears.
    val visible = QUESTIONNAIRE_APPS.filter {
        state.showAllApps || it.popular || it.id in state.apps
    }
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        visible.forEach { app ->
            AppChip(app, active = app.id in state.apps) { vm.toggleApp(app.id) }
        }
    }

    val hidden = QUESTIONNAIRE_APPS.size - visible.size
    if (hidden > 0 || state.showAllApps) {
        Spacer(Modifier.height(12.dp))
        Row(
            Modifier
                .clip(RoundedCornerShape(999.dp))
                .border(BorderStroke(1.5.dp, Ink200), RoundedCornerShape(999.dp))
                .clickable(onClick = vm::toggleAllApps)
                .padding(horizontal = 14.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.Filled.ExpandMore, contentDescription = null, tint = Ink500, modifier = Modifier.size(18.dp))
            Spacer(Modifier.size(6.dp))
            Text(
                if (state.showAllApps) stringResource(R.string.q_apps_show_less)
                else stringResource(R.string.q_apps_show_more, hidden),
                style = MaterialTheme.typography.bodyMedium,
                color = Ink500,
            )
        }
    }

    // Custom blocklist — block specific websites by name.
    Spacer(Modifier.height(20.dp))
    WeqayaCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.Public, contentDescription = null, tint = Teal500, modifier = Modifier.size(20.dp))
            Spacer(Modifier.size(8.dp))
            Text(
                stringResource(R.string.q_denylist_title),
                style = MaterialTheme.typography.titleMedium,
                color = Brand800,
            )
        }
        Spacer(Modifier.height(6.dp))
        Text(
            stringResource(R.string.q_denylist_desc),
            style = MaterialTheme.typography.bodySmall,
            color = Ink500,
        )
        Spacer(Modifier.height(12.dp))
        DomainEditor(
            items = state.denylist,
            onAdd = vm::addDomain,
            onRemove = vm::removeDomain,
        )
    }

    Spacer(Modifier.height(16.dp))
    ToggleRow(
        title = stringResource(R.string.q_safe_search_title),
        subtitle = stringResource(R.string.q_safe_search_desc),
        icon = Icons.Filled.VerifiedUser,
        checked = state.safeSearch,
        onToggle = { vm.setSafeSearch(!state.safeSearch) },
    )
    ToggleRow(
        title = stringResource(R.string.q_block_bypass_title),
        subtitle = stringResource(R.string.q_block_bypass_desc),
        icon = Icons.Filled.Lock,
        checked = state.blockBypass,
        onToggle = { vm.setBlockBypass(!state.blockBypass) },
    )
}

/**
 * A blocked app reads as blocked: red, with a "banned" mark and a struck-through
 * name, so the choice is unmistakable at a glance — exactly like the website.
 */
@Composable
private fun AppChip(app: QApp, active: Boolean, onClick: () -> Unit) {
    val shape = RoundedCornerShape(999.dp)
    Row(
        Modifier
            .clip(shape)
            .background(if (active) Alert500 else MaterialTheme.colorScheme.surface)
            .border(BorderStroke(1.5.dp, if (active) Alert500 else Ink200), shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            if (active) Icons.Filled.Block else app.icon,
            contentDescription = null,
            tint = if (active) Color.White else Ink500,
            modifier = Modifier.size(17.dp),
        )
        Spacer(Modifier.size(6.dp))
        Text(
            app.label,
            style = MaterialTheme.typography.bodyMedium,
            color = if (active) Color.White else Ink500,
            textDecoration = if (active) TextDecoration.LineThrough else null,
        )
    }
}

@Composable
private fun ToggleRow(
    title: String,
    subtitle: String,
    icon: ImageVector,
    checked: Boolean,
    onToggle: () -> Unit,
) {
    val shape = RoundedCornerShape(16.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .padding(vertical = 5.dp)
            .clip(shape)
            .background(if (checked) Teal50 else MaterialTheme.colorScheme.surface)
            .border(BorderStroke(if (checked) 2.dp else 1.5.dp, if (checked) Teal400 else Ink200), shape)
            .clickable(onClick = onToggle)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier
                .size(44.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(if (checked) Teal400 else Brand50),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                icon,
                contentDescription = null,
                tint = if (checked) Color.White else MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(21.dp),
            )
        }
        Spacer(Modifier.size(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge, color = Brand800)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = Ink500)
        }
        Spacer(Modifier.size(12.dp))
        Switch(
            checked = checked,
            onCheckedChange = { onToggle() },
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = Teal400,
            ),
        )
    }
}

@Composable
private fun DomainEditor(
    items: List<String>,
    onAdd: (String) -> Unit,
    onRemove: (String) -> Unit,
) {
    var value by remember { mutableStateOf("") }
    Column {
        Row(verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = value,
                onValueChange = { value = it },
                singleLine = true,
                placeholder = { Text("example.com") },
                shape = RoundedCornerShape(14.dp),
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Uri,
                    imeAction = ImeAction.Done,
                ),
                keyboardActions = KeyboardActions(onDone = { onAdd(value); value = "" }),
                modifier = Modifier.weight(1f),
            )
            Spacer(Modifier.size(8.dp))
            Button(
                onClick = { onAdd(value); value = "" },
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = Color.White,
                ),
                modifier = Modifier.height(52.dp),
            ) {
                Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(4.dp))
                Text(stringResource(R.string.q_denylist_add))
            }
        }
        if (items.isNotEmpty()) {
            Spacer(Modifier.height(10.dp))
            DomainChips(items, onRemove)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun DomainChips(items: List<String>, onRemove: (String) -> Unit) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        items.forEach { domain ->
            Row(
                Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(Ink100)
                    .padding(start = 12.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(domain, style = MaterialTheme.typography.bodyMedium, color = Brand800)
                Spacer(Modifier.size(4.dp))
                IconButton(onClick = { onRemove(domain) }, modifier = Modifier.size(22.dp)) {
                    Icon(
                        Icons.Filled.Close,
                        contentDescription = stringResource(R.string.q_denylist_remove, domain),
                        tint = Ink500,
                        modifier = Modifier.size(16.dp),
                    )
                }
            }
        }
    }
}

/* ── Beneficiaries: how many people this protection will help ──────── */

@Composable
private fun BeneficiariesStep(state: QuestionnaireUiState, vm: QuestionnaireViewModel) {
    StepHeader(
        eyebrow = stringResource(R.string.q_eyebrow_beneficiaries),
        title = stringResource(R.string.q_beneficiaries_title),
        subtitle = stringResource(R.string.q_beneficiaries_subtitle),
    )

    val count = state.beneficiaryCount
    WeqayaCard {
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            StepperButton(
                icon = Icons.Filled.Remove,
                description = stringResource(R.string.q_beneficiaries_decrease),
            ) { vm.setBeneficiaryCount(count - 1) }
            Column(
                Modifier.widthIn(min = 120.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Groups, contentDescription = null, tint = Teal500, modifier = Modifier.size(28.dp))
                    Spacer(Modifier.size(8.dp))
                    Text(
                        count.toString(),
                        style = MaterialTheme.typography.headlineLarge,
                        color = Brand800,
                    )
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    stringResource(
                        if (count == 1) R.string.q_beneficiaries_one else R.string.q_beneficiaries_many,
                    ),
                    style = MaterialTheme.typography.bodySmall,
                    color = Ink500,
                )
            }
            StepperButton(
                icon = Icons.Filled.Add,
                description = stringResource(R.string.q_beneficiaries_increase),
            ) { vm.setBeneficiaryCount(count + 1) }
        }
    }

    Spacer(Modifier.height(14.dp))
    Row(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally),
    ) {
        listOf(1, 2, 3, 5, 8).forEach { n ->
            val active = count == n
            Box(
                Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(if (active) Teal400 else MaterialTheme.colorScheme.surface)
                    .border(
                        BorderStroke(1.5.dp, if (active) Teal400 else Ink200),
                        RoundedCornerShape(999.dp),
                    )
                    .clickable { vm.setBeneficiaryCount(n) }
                    .padding(horizontal = 18.dp, vertical = 9.dp),
            ) {
                Text(
                    if (n == 8) "+8" else n.toString(),
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (active) Color.White else Ink500,
                )
            }
        }
    }
}

@Composable
private fun StepperButton(icon: ImageVector, description: String, onClick: () -> Unit) {
    Box(
        Modifier
            .size(46.dp)
            .clip(RoundedCornerShape(999.dp))
            .border(BorderStroke(1.5.dp, Ink200), RoundedCornerShape(999.dp))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            icon,
            contentDescription = description,
            tint = MaterialTheme.colorScheme.primary,
            modifier = Modifier.size(22.dp),
        )
    }
}

/* ── Sign-up + provisioning ────────────────────────────────────────── */

@Composable
private fun SignupForm(state: QuestionnaireUiState, viewModel: QuestionnaireViewModel) {
    OutlinedTextField(
        value = state.name,
        onValueChange = viewModel::onName,
        label = { Text(stringResource(R.string.q_name_label)) },
        singleLine = true,
        enabled = !state.loading,
        shape = RoundedCornerShape(16.dp),
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
        modifier = Modifier.fillMaxWidth(),
    )
    Spacer(Modifier.height(14.dp))
    PhoneField(
        country = state.country,
        national = state.national,
        onCountryChange = viewModel::onCountry,
        onNationalChange = viewModel::onNational,
        enabled = !state.loading,
        isError = false,
        imeAction = ImeAction.Next,
    )
    Spacer(Modifier.height(14.dp))
    OutlinedTextField(
        value = state.password,
        onValueChange = viewModel::onPassword,
        label = { Text(stringResource(R.string.login_password_label)) },
        singleLine = true,
        enabled = !state.loading,
        visualTransformation = if (state.showPassword) VisualTransformation.None else PasswordVisualTransformation(),
        trailingIcon = {
            IconButton(onClick = viewModel::togglePasswordVisibility) {
                Icon(
                    imageVector = if (state.showPassword) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                    contentDescription = stringResource(
                        if (state.showPassword) R.string.login_hide_password else R.string.login_show_password,
                    ),
                )
            }
        },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth(),
    )
}

/**
 * What the person sees while the account is created and the NextDNS profile is
 * built from their answers — the website's "نجهّز ملف حمايتك المخصّص…" moment.
 */
@Composable
private fun ComputingScreen() {
    val pulse = rememberInfiniteTransition(label = "provisioning")
    val scale by pulse.animateFloat(
        initialValue = 0.94f,
        targetValue = 1.06f,
        animationSpec = infiniteRepeatable(tween(1400), RepeatMode.Reverse),
        label = "shield",
    )
    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            Modifier
                .size((96 * scale).dp)
                .clip(RoundedCornerShape(28.dp))
                .background(Teal50),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                Icons.Filled.VerifiedUser,
                contentDescription = null,
                tint = Teal500,
                modifier = Modifier.size(46.dp),
            )
        }
        Spacer(Modifier.height(28.dp))
        listOf(
            R.string.q_computing_1,
            R.string.q_computing_2,
            R.string.q_computing_3,
        ).forEachIndexed { i, res ->
            Text(
                stringResource(res),
                style = MaterialTheme.typography.bodyMedium,
                color = Ink500,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(vertical = 3.dp).alpha(1f - i * 0.22f),
            )
        }
        Spacer(Modifier.height(24.dp))
        LoadingDots()
    }
}
