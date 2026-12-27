package com.weqaya.protect.ui.volunteer

import androidx.activity.compose.BackHandler
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ScrollState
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Brush
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.VolunteerOffer
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.Chips
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.ScreenHeader
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.SegmentedProgress
import com.weqaya.protect.ui.components.fieldColors
import com.weqaya.protect.ui.components.softShadow
import com.weqaya.protect.ui.login.PhoneAnswer
import com.weqaya.protect.ui.login.PhoneCheck
import com.weqaya.protect.ui.theme.Alert700
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.Teal50
import com.weqaya.protect.ui.theme.Teal600
import kotlinx.coroutines.flow.first

/** A way to help. [value] matches lib/volunteer-ways.ts. */
class Way(val value: String, val icon: ImageVector, val title: Int, val sub: Int)

val WAYS = listOf(
    Way("spread", Icons.Rounded.Campaign, R.string.volunteer_spread, R.string.volunteer_spread_sub),
    Way("setup", Icons.Rounded.Build, R.string.volunteer_setup, R.string.volunteer_setup_sub),
    Way("guidance", Icons.Rounded.VolunteerActivism, R.string.volunteer_guidance, R.string.volunteer_guidance_sub),
    Way("content", Icons.Rounded.Brush, R.string.volunteer_content, R.string.volunteer_content_sub),
    Way("tech", Icons.Rounded.Code, R.string.volunteer_tech, R.string.volunteer_tech_sub),
    Way("other", Icons.Rounded.Lightbulb, R.string.volunteer_other, R.string.volunteer_other_sub),
)

/** «تطوّع معنا»: how they'd like to help, and enough about them to know where they fit. It arrives in the website's dashboard. */
@Composable
fun VolunteerScreen(onBack: () -> Unit, viewModel: VolunteerViewModel = hiltViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val back = { if (!viewModel.back()) onBack() }
    BackHandler(onBack = back)
    VolunteerContent(state, back, viewModel::onOffer, viewModel::next, viewModel::onPhone)
}

@Composable
fun VolunteerContent(
    state: VolunteerUiState,
    onBack: () -> Unit = {},
    onOffer: (VolunteerOffer) -> Unit = {},
    onNext: () -> Unit = {},
    onPhone: (PhoneAnswer) -> Unit = {},
) {
    if (state.sent) return Thanks(onBack)
    Column(Modifier.fillMaxSize().background(Canvas).navigationBarsPadding().imePadding()) {
        ScreenHeader(stringResource(R.string.volunteer_title), onBack, stringResource(R.string.volunteer_subtitle))
        val steps = VolunteerStep.entries.size
        Row(Modifier.padding(horizontal = Gutter).padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            SegmentedProgress(state.step.ordinal, steps, Modifier.weight(1f))
            Spacer(Modifier.width(12.dp))
            Text(
                stringResource(R.string.strength_count, state.step.ordinal + 1, steps),
                style = MaterialTheme.typography.labelMedium,
                color = Ink600,
            )
        }
        // Each page keeps its own scroll, so a new one starts at its top.
        key(state.step) {
            val scroll = rememberScrollState()
            Column(
                Modifier.weight(1f).verticalScroll(scroll).padding(horizontal = Gutter).padding(top = 12.dp, bottom = 24.dp),
            ) {
                when (state.step) {
                    VolunteerStep.Ways -> WaysStep(state.offer, onOffer, scroll)
                    VolunteerStep.About -> AboutStep(state.offer, onOffer)
                    VolunteerStep.Skills -> SkillsStep(state, onOffer, onPhone)
                }
            }
        }
        Column(Modifier.fillMaxWidth().background(Surface).padding(horizontal = Gutter, vertical = 12.dp)) {
            state.errorRes?.let {
                Text(stringResource(it), style = MaterialTheme.typography.bodyMedium, color = Alert700)
                Spacer(Modifier.height(8.dp))
            }
            GradientButton(
                stringResource(if (state.step == VolunteerStep.Skills) R.string.volunteer_action else R.string.q_next),
                onNext,
                enabled = state.canProceed,
                loading = state.sending,
            )
        }
    }
}

@Composable
private fun WaysStep(offer: VolunteerOffer, onOffer: (VolunteerOffer) -> Unit, scroll: ScrollState) {
    // «بطريقة أخرى» is told in words, so the box for them comes into sight.
    val other = "other" in offer.ways
    LaunchedEffect(other) {
        if (other) scroll.animateScrollTo(snapshotFlow { scroll.maxValue }.first { it in 1 until Int.MAX_VALUE })
    }
    SectionTitle(stringResource(R.string.volunteer_ways), desc = stringResource(R.string.volunteer_ways_desc))
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        WAYS.forEach { w -> WayRow(w, w.value in offer.ways) { onOffer(offer.copy(ways = offer.ways.toggle(w.value))) } }
    }
    if (other) {
        Spacer(Modifier.height(18.dp))
        Answer(offer.note, R.string.volunteer_note_other, R.string.volunteer_note_other_hint, lines = 2) { onOffer(offer.copy(note = it)) }
    }
}

@Composable
private fun AboutStep(offer: VolunteerOffer, onOffer: (VolunteerOffer) -> Unit) {
    SectionTitle(stringResource(R.string.volunteer_about), desc = stringResource(R.string.volunteer_about_desc))
    Spacer(Modifier.height(6.dp))
    Question(R.string.volunteer_age)
    Chips(AGES, setOf(offer.age), { onOffer(offer.copy(age = it)) })
    if (offer.age == "under18") {
        Spacer(Modifier.height(12.dp))
        Notice(stringResource(R.string.volunteer_young), Icons.Rounded.FavoriteBorder)
    }
    Spacer(Modifier.height(24.dp))
    Question(R.string.volunteer_occupation)
    Chips(OCCUPATIONS, setOf(offer.occupation), { id ->
        // What a student studies isn't their work, so it isn't carried over.
        val same = id == offer.occupation || (id in WORKING && offer.occupation in WORKING)
        onOffer(offer.copy(occupation = id, job = if (same) offer.job else ""))
    })
    if (offer.occupation in WORKING) {
        Spacer(Modifier.height(12.dp))
        Answer(offer.job, R.string.volunteer_job, R.string.volunteer_job_hint) { onOffer(offer.copy(job = it)) }
    } else if (offer.occupation == "student") {
        Spacer(Modifier.height(12.dp))
        Answer(offer.job, R.string.volunteer_study, R.string.volunteer_study_hint) { onOffer(offer.copy(job = it)) }
    }
    Spacer(Modifier.height(24.dp))
    Question(R.string.volunteer_gender, R.string.volunteer_gender_desc)
    // Optional, so a second tap takes it back.
    Chips(GENDERS, setOf(offer.gender), { onOffer(offer.copy(gender = if (it == offer.gender) "" else it)) })
    Spacer(Modifier.height(24.dp))
    Answer(offer.city, R.string.volunteer_city) { onOffer(offer.copy(city = it)) }
}

@Composable
private fun SkillsStep(state: VolunteerUiState, onOffer: (VolunteerOffer) -> Unit, onPhone: (PhoneAnswer) -> Unit) {
    val offer = state.offer
    Question(R.string.volunteer_hours, R.string.volunteer_hours_desc)
    Chips(HOURS, setOf(offer.hours), { onOffer(offer.copy(hours = it)) })
    Spacer(Modifier.height(24.dp))
    Question(R.string.volunteer_skills, R.string.volunteer_skills_desc)
    Chips(SKILLS, offer.skills.toSet(), { onOffer(offer.copy(skills = offer.skills.toggle(it))) }, many = true)
    Spacer(Modifier.height(16.dp))
    Answer(offer.skillsNote, R.string.volunteer_skills_note, readOnly = state.sending) { onOffer(offer.copy(skillsNote = it)) }
    Spacer(Modifier.height(10.dp))
    PhoneCheck(state.phone, !state.sending, onPhone)
    Text(stringResource(R.string.volunteer_reach), style = MaterialTheme.typography.bodyMedium, color = Ink600)
}

private fun List<String>.toggle(id: String) = if (id in this) this - id else this + id

@Composable
private fun Question(title: Int, desc: Int? = null) {
    Text(
        stringResource(title),
        style = MaterialTheme.typography.titleMedium,
        color = Brand800,
        modifier = Modifier.semantics { heading() },
    )
    if (desc != null) Text(stringResource(desc), style = MaterialTheme.typography.bodyMedium, color = Ink600)
    Spacer(Modifier.height(10.dp))
}

@Composable
private fun Answer(value: String, label: Int, hint: Int? = null, lines: Int = 1, readOnly: Boolean = false, onChange: (String) -> Unit) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        readOnly = readOnly,
        label = { Text(stringResource(label)) },
        placeholder = hint?.let { { Text(stringResource(it), color = Ink600) } },
        singleLine = lines == 1,
        minLines = lines,
        maxLines = if (lines == 1) 1 else 5,
        shape = ControlShape,
        colors = fieldColors(),
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
private fun WayRow(way: Way, picked: Boolean, onClick: () -> Unit) {
    val bg by animateColorAsState(if (picked) Teal50 else Surface, label = "way")
    Row(
        Modifier
            .fillMaxWidth()
            .softShadow(CardShape)
            .clip(CardShape)
            .background(bg)
            .border(BorderStroke(2.dp, if (picked) Teal600 else Color.Transparent), CardShape)
            .toggleable(picked, role = Role.Checkbox) { onClick() }
            .padding(14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconTile(way.icon, tint = if (picked) Color.White else Brand500, background = if (picked) Teal600 else Brand50)
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(stringResource(way.title), style = MaterialTheme.typography.titleMedium, color = Brand800)
            Text(stringResource(way.sub), style = MaterialTheme.typography.bodyMedium, color = Ink600)
        }
        Spacer(Modifier.width(8.dp))
        Icon(
            if (picked) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
            contentDescription = null,
            tint = if (picked) Teal600 else Ink200,
            modifier = Modifier.size(26.dp),
        )
    }
}

@Composable
private fun Thanks(onBack: () -> Unit) {
    Column(
        Modifier
            .fillMaxSize()
            .background(Canvas)
            .statusBarsPadding()
            .navigationBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 28.dp, vertical = 72.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Mascot(Mood.Happy, Modifier.height(130.dp))
        Spacer(Modifier.height(24.dp))
        Text(
            stringResource(R.string.volunteer_done_title),
            style = MaterialTheme.typography.headlineMedium,
            color = Brand800,
            textAlign = TextAlign.Center,
            modifier = Modifier.semantics { heading() },
        )
        Spacer(Modifier.height(8.dp))
        Text(
            stringResource(R.string.volunteer_done_body),
            style = MaterialTheme.typography.bodyLarge,
            color = Ink600,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(28.dp))
        GradientButton(stringResource(R.string.volunteer_done_action), onBack)
    }
}
