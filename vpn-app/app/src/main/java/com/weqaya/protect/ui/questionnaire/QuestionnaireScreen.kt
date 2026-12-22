package com.weqaya.protect.ui.questionnaire

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.AppTile
import com.weqaya.protect.ui.components.BackButton
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.DomainEditor
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.LoadingDots
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.PasswordField
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.SegmentedProgress
import com.weqaya.protect.ui.components.SwitchRow
import com.weqaya.protect.ui.components.TileGrid
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.arabic
import com.weqaya.protect.ui.components.fieldColors
import com.weqaya.protect.ui.components.softShadow
import com.weqaya.protect.ui.login.Country
import com.weqaya.protect.ui.login.PhoneField
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.Teal50
import com.weqaya.protect.ui.theme.Teal600
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** How many app tiles show before "more": three tidy rows, not a wall of 27. */
private const val FIRST_APPS = 9

data class QuestionnaireActions(
    val onAudience: (String) -> Unit = {},
    val onBlock: (String) -> Unit = {},
    val onApp: (String) -> Unit = {},
    val onAllApps: () -> Unit = {},
    val onAddDomain: (String) -> Unit = {},
    val onRemoveDomain: (String) -> Unit = {},
    val onSafeSearch: (Boolean) -> Unit = {},
    val onBlockBypass: (Boolean) -> Unit = {},
    val onCount: (Int) -> Unit = {},
    val onName: (String) -> Unit = {},
    val onCountry: (Country) -> Unit = {},
    val onNational: (String) -> Unit = {},
    val onPassword: (String) -> Unit = {},
    val onTogglePassword: () -> Unit = {},
    val onNext: () -> Unit = {},
    val onBack: () -> Unit = {},
    val onSignIn: () -> Unit = {},
)

/**
 * The new-user assessment — the website's questionnaire, natively: the same
 * questions in the same order, with the same audience-based recommendation
 * pre-filling the protection choices. Sign-up comes last, once there is
 * something of the user's own to save.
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
    val back = { if (viewModel.back()) onExit() }

    LaunchedEffect(state.signedIn) { if (state.signedIn) onSignedIn() }

    // System back walks the steps, then leaves the questionnaire on step 0.
    BackHandler(onBack = back)

    QuestionnaireContent(
        state = state,
        actions = QuestionnaireActions(
            onAudience = { value ->
                val step = state.step
                viewModel.selectAudience(value)
                // A gentle pause, then move on — the flow should feel
                // effortless, not like submitting a form.
                scope.launch {
                    delay(260)
                    viewModel.advanceFrom(step)
                }
            },
            onBlock = viewModel::toggleBlock,
            onApp = viewModel::toggleApp,
            onAllApps = viewModel::toggleAllApps,
            onAddDomain = viewModel::addDomain,
            onRemoveDomain = viewModel::removeDomain,
            onSafeSearch = viewModel::setSafeSearch,
            onBlockBypass = viewModel::setBlockBypass,
            onCount = viewModel::setBeneficiaryCount,
            onName = viewModel::onName,
            onCountry = viewModel::onCountry,
            onNational = viewModel::onNational,
            onPassword = viewModel::onPassword,
            onTogglePassword = viewModel::togglePasswordVisibility,
            onNext = viewModel::next,
            onBack = back,
            onSignIn = onSignIn,
        ),
    )
}

@Composable
fun QuestionnaireContent(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    // Provisioning takes a few seconds; show what's happening rather than a
    // spinner on a dead form.
    if (state.loading) {
        ComputingScreen()
        return
    }

    val scroll = rememberScrollState()
    // Every new step starts at the top, never mid-scroll.
    LaunchedEffect(state.step) { scroll.scrollTo(0) }

    Column(
        Modifier.fillMaxSize().background(Canvas).statusBarsPadding().navigationBarsPadding().imePadding(),
    ) {
        Row(
            Modifier.fillMaxWidth().padding(start = 12.dp, end = Gutter, top = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BackButton(actions.onBack)
            Spacer(Modifier.width(4.dp))
            SegmentedProgress(state.step, state.totalSteps, Modifier.weight(1f))
            // The number of steps depends on the first answer, so don't promise one
            // before it's given.
            if (state.audience != null) {
                Spacer(Modifier.width(14.dp))
                Text(
                    stringResource(R.string.strength_count, state.step + 1, state.totalSteps),
                    style = MaterialTheme.typography.labelMedium,
                    color = Ink600,
                )
            }
        }

        Column(
            Modifier.weight(1f).verticalScroll(scroll).padding(horizontal = Gutter).padding(top = 18.dp, bottom = 20.dp),
        ) {
            when (state.phase) {
                Phase.AUDIENCE -> AudienceStep(state, actions)
                Phase.BLOCK -> BlockStep(state, actions)
                Phase.APPS -> AppsStep(state, actions)
                Phase.BENEFICIARIES -> BeneficiariesStep(state, actions)
                Phase.SIGNUP -> SignupStep(state, actions)
            }
            state.errorRes?.let {
                Spacer(Modifier.height(14.dp))
                Notice(stringResource(it), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
            }
        }

        // The first question answers itself with a tap: no dead button under it
        // until coming back to it with an answer already given.
        if (state.phase != Phase.AUDIENCE || state.audience != null) {
            GradientButton(
                text = stringResource(
                    when {
                        state.isLastStep -> R.string.q_create
                        state.phase == Phase.APPS && state.apps.isEmpty() && state.denylist.isEmpty() -> R.string.q_apps_skip
                        else -> R.string.q_next
                    },
                ),
                onClick = actions.onNext,
                enabled = state.canProceed,
                modifier = Modifier.padding(horizontal = Gutter).padding(top = 10.dp, bottom = 16.dp),
            )
        }
    }
}

/* ── Steps ─────────────────────────────────────────────────────────── */

@Composable
private fun StepHeader(title: String, subtitle: String) {
    Text(
        title,
        style = MaterialTheme.typography.headlineLarge,
        color = Brand800,
        modifier = Modifier.semantics { heading() },
    )
    Spacer(Modifier.height(4.dp))
    Text(subtitle, style = MaterialTheme.typography.bodyLarge, color = Ink600)
    Spacer(Modifier.height(22.dp))
}

@Composable
private fun AudienceStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    StepHeader(stringResource(R.string.q_audience_title), stringResource(R.string.q_audience_subtitle))
    val (others, home) = AUDIENCE_OPTIONS.partition { it.value == "someone_else" || it.value == "another_family" }
    val option: @Composable (QOption, Modifier) -> Unit = { o, modifier ->
        AudienceTile(o, state.audience == o.value, { actions.onAudience(o.value) }, modifier)
    }
    TileGrid(home, columns = 2, tile = option)
    Spacer(Modifier.height(24.dp))
    Text(
        stringResource(R.string.q_group_others),
        style = MaterialTheme.typography.titleMedium,
        color = Ink600,
        modifier = Modifier.padding(start = 4.dp, bottom = 10.dp),
    )
    TileGrid(others, columns = 2, tile = option)
}

@Composable
private fun AudienceTile(option: QOption, selected: Boolean, onClick: () -> Unit, modifier: Modifier) {
    val bg by animateColorAsState(if (selected) Teal50 else Surface, label = "audience")
    Column(
        modifier
            .softShadow(CardShape)
            .clip(CardShape)
            .background(bg)
            .border(BorderStroke(2.dp, if (selected) Teal600 else Color.Transparent), CardShape)
            .selectable(selected, role = Role.RadioButton, onClick = onClick)
            .padding(16.dp),
    ) {
        IconTile(
            option.icon,
            tint = if (selected) Color.White else Brand500,
            background = if (selected) Teal600 else Brand50,
            size = 52.dp,
        )
        Spacer(Modifier.height(14.dp))
        Text(option.label, style = MaterialTheme.typography.titleLarge, color = Brand800)
        Text(option.description, style = MaterialTheme.typography.bodySmall, color = Ink600, minLines = 2)
    }
}

@Composable
private fun BlockStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    StepHeader(stringResource(R.string.q_block_title), stringResource(R.string.q_block_subtitle))
    state.audience?.let {
        Notice(
            stringResource(
                when (it) {
                    "self" -> R.string.q_recommend_self
                    "child" -> R.string.q_recommend_child
                    "teen" -> R.string.q_recommend_teen
                    "family" -> R.string.q_recommend_family
                    else -> R.string.q_recommend_other
                },
            ),
            Icons.Rounded.CheckCircle,
            tone = NoticeTone.Good,
        )
        Spacer(Modifier.height(12.dp))
    }
    // The filter runs on this phone and nowhere else. Said before the choices,
    // not discovered after blocking your own apps.
    if (state.forSomeoneElse) {
        Notice(stringResource(R.string.q_this_phone), Icons.Rounded.Info)
        Spacer(Modifier.height(16.dp))
    }
    WeqayaCard(padding = 0.dp) {
        BLOCK_OPTIONS.forEach { o ->
            val locked = o.value == LOCKED_BLOCK
            SwitchRow(
                title = o.label,
                subtitle = o.description,
                icon = o.icon,
                checked = locked || o.value in state.block,
                locked = locked,
                onChange = { actions.onBlock(o.value) },
            )
        }
    }
}

@Composable
private fun AppsStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    StepHeader(stringResource(R.string.q_apps_title), stringResource(R.string.q_apps_subtitle))

    // Anything already selected stays visible, so a choice never disappears.
    val visible = QUESTIONNAIRE_APPS.filterIndexed { i, app ->
        state.showAllApps || i < FIRST_APPS || app.id in state.apps
    }
    val covered = appsCoveredBy(state.block)
    if (covered.isNotEmpty()) {
        Notice(stringResource(R.string.q_apps_covered), Icons.Rounded.Info)
        Spacer(Modifier.height(14.dp))
    }
    TileGrid(visible) { app, modifier ->
        val inCategory = app.id in covered
        AppTile(app.id, app.label, app.icon, inCategory || app.id in state.apps, { if (!inCategory) actions.onApp(app.id) }, modifier)
    }
    if (visible.size < QUESTIONNAIRE_APPS.size || state.showAllApps) {
        QuietButton(
            stringResource(if (state.showAllApps) R.string.q_apps_show_less else R.string.q_apps_show_more),
            actions.onAllApps,
            Modifier.fillMaxWidth().padding(top = 6.dp),
        )
    }

    Spacer(Modifier.height(22.dp))
    SectionTitle(stringResource(R.string.q_extra_title))
    WeqayaCard(padding = 0.dp) {
        SwitchRow(
            title = stringResource(R.string.q_safe_search_title),
            subtitle = stringResource(R.string.q_safe_search_desc),
            icon = Icons.Rounded.Search,
            checked = state.safeSearch,
            onChange = actions.onSafeSearch,
        )
        SwitchRow(
            title = stringResource(R.string.q_block_bypass_title),
            subtitle = stringResource(R.string.q_block_bypass_desc),
            icon = Icons.Rounded.Lock,
            checked = state.blockBypass,
            onChange = actions.onBlockBypass,
        )
    }

    Spacer(Modifier.height(26.dp))
    SectionTitle(stringResource(R.string.q_denylist_title), desc = stringResource(R.string.q_denylist_desc))
    DomainEditor(state.denylist, actions.onAddDomain, actions.onRemoveDomain)
}

@Composable
private fun BeneficiariesStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    StepHeader(stringResource(R.string.q_beneficiaries_title), stringResource(R.string.q_beneficiaries_subtitle))
    val count = state.beneficiaryCount
    WeqayaCard(padding = 28.dp) {
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            StepperButton(Icons.Rounded.Remove, stringResource(R.string.q_beneficiaries_decrease), count > 1) {
                actions.onCount(count - 1)
            }
            Column(Modifier.widthIn(min = 136.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(count.arabic(), style = MaterialTheme.typography.displaySmall, color = Brand800)
                Text(
                    pluralStringResource(R.plurals.people, count),
                    style = MaterialTheme.typography.bodyMedium,
                    color = Ink600,
                )
            }
            StepperButton(Icons.Rounded.Add, stringResource(R.string.q_beneficiaries_increase), true) {
                actions.onCount(count + 1)
            }
        }
    }
    Spacer(Modifier.height(16.dp))
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf(2, 3, 4, 5, 8).forEach { n ->
            val active = count == n
            Text(
                n.arabic(),
                style = MaterialTheme.typography.titleMedium,
                color = if (active) Color.White else Brand500,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .weight(1f)
                    .clip(PillShape)
                    .background(if (active) Teal600 else Surface)
                    .selectable(active, role = Role.RadioButton) { actions.onCount(n) }
                    .padding(vertical = 12.dp),
            )
        }
    }
}

@Composable
private fun StepperButton(icon: ImageVector, description: String, enabled: Boolean, onClick: () -> Unit) {
    IconButton(
        onClick = onClick,
        enabled = enabled,
        modifier = Modifier.size(56.dp).clip(CircleShape).background(if (enabled) Brand50 else Canvas),
    ) {
        Icon(icon, contentDescription = description, tint = if (enabled) Brand500 else Ink200, modifier = Modifier.size(28.dp))
    }
}

@Composable
private fun SignupStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    StepHeader(stringResource(R.string.q_signup_title), stringResource(R.string.q_signup_subtitle))

    // What they've just built, so the form reads as saving it, not as a toll.
    val types = (state.block + LOCKED_BLOCK).size
    val apps = state.apps.size
    val summary = stringResource(R.string.q_summary, pluralStringResource(R.plurals.content_types, types, types))
    Notice(
        if (apps == 0) summary
        else summary + " " + stringResource(R.string.q_summary_apps, pluralStringResource(R.plurals.apps_count, apps, apps)),
        Icons.Rounded.CheckCircle,
        tone = NoticeTone.Good,
    )
    Spacer(Modifier.height(16.dp))
    WeqayaCard {
        OutlinedTextField(
            value = state.name,
            onValueChange = actions.onName,
            label = { Text(stringResource(R.string.q_name_label)) },
            singleLine = true,
            shape = ControlShape,
            colors = fieldColors(),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(12.dp))
        PhoneField(
            country = state.country,
            national = state.national,
            onCountryChange = actions.onCountry,
            onNationalChange = actions.onNational,
            enabled = true,
            isError = false,
            imeAction = ImeAction.Next,
        )
        Spacer(Modifier.height(12.dp))
        PasswordField(
            value = state.password,
            onValueChange = actions.onPassword,
            visible = state.showPassword,
            onToggleVisible = actions.onTogglePassword,
            enabled = true,
            // The view model ignores an incomplete form.
            onDone = actions.onNext,
            hint = stringResource(R.string.q_password_hint),
        )
    }
    Spacer(Modifier.height(8.dp))
    // Someone who already has an account and only realises it here shouldn't
    // have to walk all the way back out.
    QuietButton(stringResource(R.string.q_have_account), actions.onSignIn, Modifier.fillMaxWidth())
}

/* ── Provisioning ──────────────────────────────────────────────────── */

/** Shown while the account is created and the protection built from the answers. */
@Composable
private fun ComputingScreen() {
    val lines = listOf(R.string.q_computing_1, R.string.q_computing_2, R.string.q_computing_3)
    var index by remember { mutableIntStateOf(0) }
    LaunchedEffect(Unit) {
        while (index < lines.lastIndex) {
            delay(2_200)
            index++
        }
    }
    Column(
        Modifier.fillMaxSize().background(Canvas).padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Mascot(Mood.Focus, Modifier.height(150.dp))
        Spacer(Modifier.height(28.dp))
        AnimatedContent(index, transitionSpec = { fadeIn() togetherWith fadeOut() }, label = "computing") { i ->
            Text(
                stringResource(lines[i]),
                style = MaterialTheme.typography.headlineSmall,
                color = Brand800,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
        Spacer(Modifier.height(20.dp))
        LoadingDots()
    }
}
