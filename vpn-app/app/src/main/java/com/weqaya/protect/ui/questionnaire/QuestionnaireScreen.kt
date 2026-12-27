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
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Search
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
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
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
import com.weqaya.protect.ui.components.AlwaysBlockedApps
import com.weqaya.protect.ui.components.AppTile
import com.weqaya.protect.ui.components.BackButton
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.Chips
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
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.SwitchRow
import com.weqaya.protect.ui.components.TileGrid
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.fieldColors
import com.weqaya.protect.ui.components.softShadow
import com.weqaya.protect.ui.components.starPattern
import com.weqaya.protect.ui.login.Country
import com.weqaya.protect.ui.login.PhoneField
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Mint300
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
    val onName: (String) -> Unit = {},
    val onCountry: (Country) -> Unit = {},
    val onNational: (String) -> Unit = {},
    val onPassword: (String) -> Unit = {},
    val onTogglePassword: () -> Unit = {},
    val onHeardFrom: (String) -> Unit = {},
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
            onName = viewModel::onName,
            onCountry = viewModel::onCountry,
            onNational = viewModel::onNational,
            onPassword = viewModel::onPassword,
            onTogglePassword = viewModel::togglePasswordVisibility,
            onHeardFrom = viewModel::onHeardFrom,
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

    Column(Modifier.fillMaxSize().background(Brand800).starPattern(Color.White.copy(alpha = 0.07f)).statusBarsPadding().imePadding()) {
        Row(
            Modifier.fillMaxWidth().padding(start = 12.dp, end = Gutter, top = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BackButton(actions.onBack, tint = Color.White)
            Spacer(Modifier.width(4.dp))
            Progress(state.step, state.totalSteps, Modifier.weight(1f))
            // The number of steps depends on the first answer, so don't promise one
            // before it's given.
            if (state.audience != null) {
                Spacer(Modifier.width(14.dp))
                Text(
                    stringResource(R.string.strength_count, state.step + 1, state.totalSteps),
                    style = MaterialTheme.typography.labelMedium,
                    color = Brand100,
                )
            }
        }

        // The question scrolls away with the page, so a small phone with the
        // keyboard up still has room for the answers.
        BoxWithConstraints(Modifier.weight(1f).clipToBounds()) {
            val page = maxHeight
            Column(Modifier.verticalScroll(scroll).heightIn(min = page)) {
                QuestionHeader(state.phase)
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp))
                        .background(Canvas)
                        .padding(horizontal = Gutter)
                        .padding(top = 24.dp, bottom = 24.dp),
                ) {
                    when (state.phase) {
                        Phase.AUDIENCE -> AudienceStep(state, actions)
                        Phase.BLOCK -> BlockStep(state, actions)
                        Phase.APPS -> AppsStep(state, actions)
                        Phase.SIGNUP -> SignupStep(state, actions)
                    }
                    state.errorRes?.let {
                        Spacer(Modifier.height(14.dp))
                        Notice(stringResource(it), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
                    }
                }
                // The sheet reaches the bottom however short the answers are.
                Spacer(Modifier.weight(1f).fillMaxWidth().background(Canvas))
            }
        }

        // The first question answers itself with a tap: no dead button under it
        // until coming back to it with an answer already given.
        if (state.phase != Phase.AUDIENCE || state.audience != null) {
            Box(Modifier.fillMaxWidth().background(Surface).navigationBarsPadding().padding(horizontal = Gutter, vertical = 12.dp)) {
                GradientButton(
                    text = stringResource(
                        when {
                            state.isLastStep -> R.string.q_create
                            state.phase == Phase.APPS && (state.apps - ALWAYS_BLOCKED_APPS).isEmpty() && state.denylist.isEmpty() -> R.string.q_apps_skip
                            else -> R.string.q_next
                        },
                    ),
                    onClick = actions.onNext,
                    enabled = state.canProceed,
                )
            }
        } else {
            Spacer(Modifier.fillMaxWidth().background(Canvas).navigationBarsPadding())
        }
    }
}

/** How far, on navy. */
@Composable
private fun Progress(current: Int, total: Int, modifier: Modifier) {
    Row(modifier, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        repeat(total) { i ->
            val color by animateColorAsState(if (i <= current) Mint300 else Color.White.copy(alpha = 0.18f), label = "progress")
            Box(Modifier.weight(1f).height(6.dp).clip(CircleShape).background(color))
        }
    }
}

/** The shield asks; the white sheet below it is the answer. */
@Composable
private fun QuestionHeader(phase: Phase) {
    val (title, subtitle) = when (phase) {
        Phase.AUDIENCE -> R.string.q_audience_title to R.string.q_audience_subtitle
        Phase.BLOCK -> R.string.q_block_title to R.string.q_block_subtitle
        Phase.APPS -> R.string.q_apps_title to R.string.q_apps_subtitle
        Phase.SIGNUP -> R.string.q_signup_title to R.string.q_signup_subtitle
    }
    Row(
        Modifier.fillMaxWidth().padding(horizontal = Gutter).padding(top = 16.dp, bottom = 24.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(
                stringResource(title),
                style = MaterialTheme.typography.headlineMedium,
                color = Color.White,
                modifier = Modifier.semantics { heading() },
            )
            Spacer(Modifier.height(4.dp))
            Text(stringResource(subtitle), style = MaterialTheme.typography.bodyMedium, color = Brand100)
        }
        Spacer(Modifier.width(16.dp))
        Mascot(if (phase == Phase.BLOCK || phase == Phase.APPS) Mood.Focus else Mood.Happy, Modifier.height(84.dp))
    }
}

/* ── Steps ─────────────────────────────────────────────────────────── */

@Composable
private fun AudienceStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    TileGrid(AUDIENCE_OPTIONS, columns = 2) { o, modifier ->
        AudienceTile(o, state.audience == o.value, { actions.onAudience(o.value) }, modifier)
    }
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
            .padding(18.dp),
    ) {
        IconTile(
            option.icon,
            tint = if (selected) Color.White else Brand500,
            background = if (selected) Teal600 else Brand50,
            size = 56.dp,
        )
        Spacer(Modifier.height(24.dp))
        Text(option.label, style = MaterialTheme.typography.titleLarge, color = Brand800)
        Text(option.description, style = MaterialTheme.typography.bodySmall, color = Ink600)
    }
}

@Composable
private fun BlockStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {
    // The filter runs on this phone and nowhere else. Said before the choices,
    // not discovered after blocking your own apps.
    if (state.forSomeoneElse) {
        Notice(stringResource(R.string.q_this_phone), Icons.Rounded.Info)
        Spacer(Modifier.height(20.dp))
    }
    // What we recommend, then what they may add. Rows never change places.
    val preset = presetForAudience(state.audience.orEmpty()).block
    val (recommended, extra) = BLOCK_OPTIONS.partition { it.value in preset }
    BlockGroup(R.string.q_group_recommended, recommended, state, actions)
    if (extra.isNotEmpty()) {
        Spacer(Modifier.height(24.dp))
        BlockGroup(R.string.q_group_extra, extra, state, actions)
    }
}

@Composable
private fun BlockGroup(title: Int, options: List<QOption>, state: QuestionnaireUiState, actions: QuestionnaireActions) {
    SectionTitle(stringResource(title))
    WeqayaCard(padding = 0.dp) {
        options.forEach { o ->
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
    SectionTitle(stringResource(R.string.apps_choose_title))
    // Anything already selected stays visible, so a choice never disappears.
    val visible = CHOOSABLE_APPS.filterIndexed { i, app ->
        state.showAllApps || i < FIRST_APPS || app.id in state.apps
    }
    val covered = appsCoveredBy(state.block)
    if (covered.isNotEmpty()) {
        Notice(stringResource(R.string.q_apps_covered), Icons.Rounded.Info)
        Spacer(Modifier.height(14.dp))
    }
    TileGrid(visible) { app, modifier ->
        val inCategory = app.id in covered
        AppTile(app.id, app.label, inCategory || app.id in state.apps, { if (!inCategory) actions.onApp(app.id) }, modifier)
    }
    if (visible.size < CHOOSABLE_APPS.size || state.showAllApps) {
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
            checked = true,
            onChange = {},
            locked = true,
        )
        SwitchRow(
            title = stringResource(R.string.q_block_bypass_title),
            subtitle = stringResource(R.string.q_block_bypass_desc),
            icon = Icons.Rounded.Lock,
            checked = true,
            onChange = {},
            locked = true,
        )
    }

    Spacer(Modifier.height(26.dp))
    SectionTitle(stringResource(R.string.q_denylist_title), desc = stringResource(R.string.q_denylist_desc))
    DomainEditor(state.denylist, actions.onAddDomain, actions.onRemoveDomain)

    // Last: there is nothing to decide here.
    Spacer(Modifier.height(26.dp))
    AlwaysBlockedApps()
}

@Composable
private fun SignupStep(state: QuestionnaireUiState, actions: QuestionnaireActions) {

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
    // Often filled in on the child's own phone, so say whose details these are.
    val guardian = state.audience == "child" || state.audience == "teen"
    if (guardian) {
        Text(stringResource(R.string.q_guardian_note), style = MaterialTheme.typography.titleMedium, color = Brand800)
        Spacer(Modifier.height(12.dp))
    }
    WeqayaCard {
        OutlinedTextField(
            value = state.name,
            onValueChange = actions.onName,
            label = { Text(stringResource(if (guardian) R.string.q_guardian_name else R.string.q_name_label)) },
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
            label = if (guardian) R.string.q_guardian_phone else R.string.login_phone_label,
        )
        Spacer(Modifier.height(6.dp))
        Text(stringResource(R.string.q_phone_why), style = MaterialTheme.typography.bodySmall, color = Ink600)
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
    Spacer(Modifier.height(20.dp))
    HeardFrom(state.heardFrom, actions.onHeardFrom)
    Spacer(Modifier.height(8.dp))
    // Someone who already has an account and only realises it here shouldn't
    // have to walk all the way back out.
    QuietButton(stringResource(R.string.q_have_account), actions.onSignIn, Modifier.fillMaxWidth())
}

/** Optional, and it holds nothing up: which people and places bring others to Weqaya. */
@Composable
private fun HeardFrom(selected: String?, onPick: (String) -> Unit) {
    Text(stringResource(R.string.q_heard_title), style = MaterialTheme.typography.titleMedium, color = Brand800)
    Spacer(Modifier.height(8.dp))
    Chips(HEARD_FROM, setOfNotNull(selected), onPick)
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
        Modifier.fillMaxSize().background(Brand800).starPattern(Color.White.copy(alpha = 0.07f)).padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Mascot(Mood.Focus, Modifier.height(150.dp))
        Spacer(Modifier.height(28.dp))
        AnimatedContent(index, transitionSpec = { fadeIn() togetherWith fadeOut() }, label = "computing") { i ->
            Text(
                stringResource(lines[i]),
                style = MaterialTheme.typography.headlineSmall,
                color = Color.White,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
        Spacer(Modifier.height(20.dp))
        LoadingDots(color = Mint300)
    }
}
