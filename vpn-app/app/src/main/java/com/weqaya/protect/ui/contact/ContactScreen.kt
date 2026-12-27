package com.weqaya.protect.ui.contact

import android.icu.text.SimpleDateFormat
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.ReportProblem
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.repeatOnLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.LoadingDots
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.MascotMessage
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.ScreenHeader
import com.weqaya.protect.ui.components.TileGrid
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
import com.weqaya.protect.ui.theme.Ink800
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.Teal50
import com.weqaya.protect.ui.theme.Teal600
import kotlinx.coroutines.delay
import java.util.Date
import java.util.Locale

/** While the conversation is on screen, a reply should just appear. */
private const val REFRESH_MS = 30_000L

data class ContactActions(
    val onBack: () -> Unit = {},
    val onRetry: () -> Unit = {},
    val onTopic: (MessageTopic) -> Unit = {},
    val onDraft: (String) -> Unit = {},
    val onSend: () -> Unit = {},
    val onVolunteer: () -> Unit = {},
    val onPhone: (PhoneAnswer) -> Unit = {},
)

private class TopicLook(val icon: ImageVector, val title: Int, val sub: Int, val hint: Int)

private fun look(topic: MessageTopic) = when (topic) {
    MessageTopic.Question ->
        TopicLook(Icons.AutoMirrored.Rounded.HelpOutline, R.string.contact_question, R.string.contact_question_sub, R.string.contact_question_hint)
    MessageTopic.Problem ->
        TopicLook(Icons.Rounded.ReportProblem, R.string.contact_problem, R.string.contact_problem_sub, R.string.contact_problem_hint)
    MessageTopic.Idea ->
        TopicLook(Icons.Rounded.Lightbulb, R.string.contact_idea, R.string.contact_idea_sub, R.string.contact_idea_hint)
}

/** «تواصل معنا»: write to us, and read the answer in the same place. */
@Composable
fun ContactScreen(onBack: () -> Unit, onVolunteer: () -> Unit, viewModel: ContactViewModel = hiltViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(lifecycle) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                viewModel.refresh()
                delay(REFRESH_MS)
            }
        }
    }
    ContactContent(
        state,
        ContactActions(onBack, viewModel::retry, viewModel::onTopic, viewModel::onDraft, viewModel::send, onVolunteer, viewModel::onPhone),
    )
}

@Composable
fun ContactContent(state: ContactUiState, actions: ContactActions) {
    val focus = remember { FocusRequester() }
    Column(Modifier.fillMaxSize().background(Canvas).navigationBarsPadding().imePadding()) {
        ScreenHeader(stringResource(R.string.settings_support), actions.onBack, stringResource(R.string.contact_subtitle))
        val messages = state.messages
        Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
            when {
                messages == null && state.loadFailed -> MascotMessage(
                    Mood.Focus,
                    stringResource(R.string.contact_load_failed),
                    action = stringResource(R.string.action_retry),
                    onAction = actions.onRetry,
                )
                messages == null -> LoadingDots()
                messages.isEmpty() -> Welcome(state.topic, actions.onVolunteer) {
                    actions.onTopic(it)
                    runCatching { focus.requestFocus() }
                }
                else -> Conversation(messages)
            }
        }
        if (messages != null) Composer(state, actions, focus)
    }
}

/** Nobody has written yet: choosing what it's about makes the first line easier. */
@Composable
private fun Welcome(selected: MessageTopic?, onVolunteer: () -> Unit, onTopic: (MessageTopic) -> Unit) {
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = Gutter).padding(top = 8.dp, bottom = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Mascot(Mood.Happy, Modifier.height(92.dp))
        Spacer(Modifier.height(14.dp))
        Text(
            stringResource(R.string.contact_welcome_title),
            style = MaterialTheme.typography.headlineSmall,
            color = Brand800,
            textAlign = TextAlign.Center,
        )
        Text(
            stringResource(R.string.contact_welcome_body),
            style = MaterialTheme.typography.bodyMedium,
            color = Ink600,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(20.dp))
        // The last tile isn't a topic: offering to help has a screen of its own.
        TileGrid(MessageTopic.entries + null, columns = 2) { topic, modifier ->
            if (topic != null) {
                val look = look(topic)
                Tile(look.icon, look.title, look.sub, topic == selected, modifier.selectable(topic == selected, role = Role.RadioButton) { onTopic(topic) })
            } else {
                Tile(Icons.Rounded.VolunteerActivism, R.string.contact_join, R.string.contact_join_sub, false, modifier.clickable(role = Role.Button, onClick = onVolunteer))
            }
        }
    }
}

@Composable
private fun Tile(icon: ImageVector, title: Int, sub: Int, selected: Boolean, modifier: Modifier) {
    val bg by animateColorAsState(if (selected) Teal50 else Surface, label = "topic")
    Column(
        Modifier
            .softShadow(CardShape)
            .clip(CardShape)
            .background(bg)
            .border(BorderStroke(2.dp, if (selected) Teal600 else Color.Transparent), CardShape)
            .then(modifier)
            .padding(14.dp),
    ) {
        IconTile(icon, tint = if (selected) Color.White else Brand500, background = if (selected) Teal600 else Brand50)
        Spacer(Modifier.height(10.dp))
        Text(stringResource(title), style = MaterialTheme.typography.titleMedium, color = Brand800)
        Text(stringResource(sub), style = MaterialTheme.typography.bodySmall, color = Ink600)
    }
}

@Composable
private fun Conversation(messages: List<Message>) {
    val list = rememberLazyListState(messages.size)
    LaunchedEffect(messages.size) { list.animateScrollToItem(messages.size) }
    LazyColumn(
        Modifier.fillMaxSize().padding(horizontal = Gutter),
        state = list,
        verticalArrangement = Arrangement.spacedBy(12.dp, Alignment.Bottom),
    ) {
        itemsIndexed(messages, key = { _, m -> m.id }) { _, m -> Bubble(m) }
        item(key = "end") {
            // Promises an answer, never how soon.
            if (!messages.last().fromTeam) {
                Row(Modifier.fillMaxWidth().padding(bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = Mint700, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(stringResource(R.string.contact_received), style = MaterialTheme.typography.bodySmall, color = Mint700)
                }
            } else {
                Spacer(Modifier.height(4.dp))
            }
        }
    }
}

@Composable
private fun Bubble(message: Message) {
    val time = remember(message.at) { SimpleDateFormat("d MMMM، h:mm a", Locale("ar", "EG")).format(Date(message.at)) }
    val ours = message.fromTeam
    Column(
        Modifier.fillMaxWidth().semantics(mergeDescendants = true) {},
        horizontalAlignment = if (ours) Alignment.End else Alignment.Start,
    ) {
        Column(
            Modifier
                .widthIn(max = 290.dp)
                .clip(
                    if (ours) RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp, bottomStart = 20.dp, bottomEnd = 6.dp)
                    else RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp, bottomEnd = 20.dp, bottomStart = 6.dp),
                )
                .background(if (ours) Surface else Brand500)
                .padding(horizontal = 16.dp, vertical = 11.dp),
        ) {
            if (ours) {
                Text(stringResource(R.string.contact_team), style = MaterialTheme.typography.labelMedium, color = Teal600)
            } else {
                message.topic?.let {
                    Text(stringResource(look(it).title), style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.8f))
                }
            }
            Text(message.text, style = MaterialTheme.typography.bodyLarge, color = if (ours) Ink800 else Color.White)
        }
        Text(time, style = MaterialTheme.typography.bodySmall, color = Ink600, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
    }
}

@Composable
private fun Composer(state: ContactUiState, actions: ContactActions, focus: FocusRequester) {
    Column(Modifier.fillMaxWidth().background(Surface).padding(start = Gutter, end = 12.dp, top = 12.dp, bottom = 12.dp)) {
        state.errorRes?.let {
            Text(stringResource(it), style = MaterialTheme.typography.bodyMedium, color = Alert700)
            Spacer(Modifier.height(8.dp))
        }
        if (!state.phoneAsked) {
            PhoneCheck(state.phone, !state.sending, actions.onPhone, Modifier.padding(end = Gutter - 12.dp))
        }
        Row(verticalAlignment = Alignment.Bottom) {
            OutlinedTextField(
                value = state.draft,
                onValueChange = actions.onDraft,
                readOnly = state.sending,
                placeholder = {
                    Text(stringResource(state.topic?.let { look(it).hint } ?: R.string.contact_hint), color = Ink600)
                },
                minLines = 1,
                maxLines = 5,
                shape = RoundedCornerShape(26.dp),
                colors = fieldColors(),
                modifier = Modifier.weight(1f).focusRequester(focus),
            )
            Spacer(Modifier.width(8.dp))
            IconButton(
                onClick = actions.onSend,
                enabled = state.canSend,
                modifier = Modifier.padding(bottom = 2.dp).size(52.dp).clip(CircleShape)
                    .background(if (state.canSend || state.sending) Brand500 else Ink200),
            ) {
                if (state.sending) {
                    LoadingDots(color = Color.White)
                } else {
                    Icon(
                        Icons.AutoMirrored.Rounded.Send,
                        contentDescription = stringResource(R.string.contact_send),
                        tint = if (state.canSend) Color.White else Ink600,
                    )
                }
            }
        }
    }
}
