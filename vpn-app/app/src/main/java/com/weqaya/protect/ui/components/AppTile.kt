package com.weqaya.protect.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.questionnaire.normalizeDomain
import com.weqaya.protect.ui.theme.Alert50
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.questionnaire.ALWAYS_BLOCKED_APPS
import com.weqaya.protect.ui.questionnaire.QUESTIONNAIRE_APPS
import com.weqaya.protect.ui.theme.Alert700
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Gold800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.ui.theme.Surface

/*
  The blocking controls, shared by sign-up and the "الحجب" tab so that a choice
  looks the same the day it's made and the day it's changed.
*/

/** Each app's own colour, so a parent finds it by eye rather than by reading. */
private val APP_COLORS = mapOf(
    "facebook" to 0xFF1877F2, "whatsapp" to 0xFF1FAF57, "messenger" to 0xFF0A7CFF,
    "instagram" to 0xFFD6336C, "tiktok" to 0xFF161823, "youtube" to 0xFFE62117,
    "twitter" to 0xFF14171A, "snapchat" to 0xFFE5B800, "telegram" to 0xFF2AA1DA,
    "discord" to 0xFF5865F2, "reddit" to 0xFFF0501E, "pinterest" to 0xFFCB1F27,
    "tinder" to 0xFFF0506E, "netflix" to 0xFFB20710, "primevideo" to 0xFF1399D6,
    "spotify" to 0xFF1AA34A, "chatgpt" to 0xFF10A37F, "zoom" to 0xFF2D8CFF,
    "amazon" to 0xFFE88B00, "skype" to 0xFF00A3E0, "fortnite" to 0xFF7B4FD0,
    "roblox" to 0xFF393B3D, "minecraft" to 0xFF5B8C3A, "playstation-network" to 0xFF0A4DA2,
    "xboxlive" to 0xFF107C10, "steam" to 0xFF1B2838, "twitch" to 0xFF9146FF,
)

/** An app as a tile: tap to block. Blocked = red ring and badge, plus the word. */
@Composable
fun AppTile(
    id: String,
    label: String,
    icon: ImageVector,
    blocked: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
    /** Replaces the word "blocked" when there is more to say, e.g. a pending request. */
    note: String? = null,
) {
    val color = Color(APP_COLORS[id] ?: 0xFF567AAE)
    val bg by animateColorAsState(if (blocked) Alert50 else Surface, label = "tile")
    val word = stringResource(if (blocked) R.string.app_blocked else R.string.app_allowed)
    Column(
        modifier
            .clip(ControlShape)
            .background(bg)
            .border(BorderStroke(1.5.dp, if (blocked) Alert500 else Ink200), ControlShape)
            .toggleable(blocked, role = Role.Checkbox) { onToggle() }
            .semantics { stateDescription = listOfNotNull(word, note).joinToString("، ") }
            .padding(horizontal = 6.dp, vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box {
            IconTile(icon, tint = Color.White, background = color, size = 42.dp)
            if (blocked) {
                Box(
                    Modifier.align(Alignment.BottomEnd).offset(x = 6.dp, y = 6.dp)
                        .size(22.dp).clip(CircleShape).background(Surface).padding(1.5.dp),
                ) {
                    Icon(Icons.Rounded.Block, contentDescription = null, tint = Alert700)
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        Text(
            label,
            style = MaterialTheme.typography.labelSmall,
            color = Brand800,
            textAlign = TextAlign.Center,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Text(
            note ?: word,
            style = MaterialTheme.typography.labelSmall,
            color = if (note != null) Gold800 else if (blocked) Alert700 else Ink600,
            textAlign = TextAlign.Center,
        )
    }
}

/** The apps nobody has to decide about, said once instead of as tiles that can't be tapped. */
@Composable
fun AlwaysBlockedNote() {
    val names = QUESTIONNAIRE_APPS.filter { it.id in ALWAYS_BLOCKED_APPS }.joinToString("، ") { "\u2068${it.label}\u2069" }
    Notice(
        title = stringResource(R.string.apps_always_title),
        text = stringResource(R.string.apps_always_body, names),
        icon = Icons.Rounded.Lock,
        tone = NoticeTone.Good,
    )
}

/** Three equal columns; short last rows keep their column width. */
@Composable
fun <T> TileGrid(items: List<T>, columns: Int = 3, tile: @Composable (T, Modifier) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        items.chunked(columns).forEach { row ->
            // Tiles beside each other end together, however their text wraps.
            Row(Modifier.height(IntrinsicSize.Max), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { tile(it, Modifier.weight(1f).fillMaxHeight()) }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

/** A protection with an on/off switch. The whole row is the switch. */
@Composable
fun SwitchRow(
    title: String,
    checked: Boolean,
    onChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    icon: ImageVector? = null,
    locked: Boolean = false,
    recommended: Boolean = false,
    /** A pending change to this switch, in words. */
    note: String? = null,
) {
    Row(
        modifier
            .fillMaxWidth()
            .toggleable(checked, enabled = !locked, role = Role.Switch, onValueChange = onChange)
            .heightIn(min = 68.dp)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            IconTile(icon, tint = if (locked) Mint700 else Brand500, background = if (locked) Mint50 else Brand50)
            Spacer(Modifier.width(14.dp))
        }
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = Brand800)
            when {
                locked -> Text(stringResource(R.string.recustomize_locked), style = MaterialTheme.typography.labelSmall, color = Mint700)
                recommended -> Text(stringResource(R.string.recustomize_recommended), style = MaterialTheme.typography.labelSmall, color = Mint700)
            }
            if (note != null) Text(note, style = MaterialTheme.typography.labelSmall, color = Gold800)
            if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodySmall, color = Ink600)
        }
        Spacer(Modifier.width(12.dp))
        if (locked) {
            // A lock, not a dead switch: it isn't broken, it's a promise.
            Box(
                Modifier.size(width = 52.dp, height = 32.dp).clip(PillShape).background(Mint50),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Rounded.Lock, contentDescription = null, tint = Mint700, modifier = Modifier.size(18.dp))
            }
        } else {
            Switch(checked = checked, onCheckedChange = null, colors = switchColors())
        }
    }
}

/** Type a site, add it, see it listed. Without [onAdd], only the list. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DomainEditor(
    items: List<String>,
    onAdd: ((String) -> Unit)?,
    onRemove: (String) -> Unit,
    note: @Composable (String) -> String? = { null },
) {
    var value by rememberSaveable { mutableStateOf("") }
    var invalid by rememberSaveable { mutableStateOf(false) }
    val submit = {
        if (normalizeDomain(value) == null) {
            invalid = value.isNotBlank()
        } else {
            onAdd?.invoke(value)
            value = ""
        }
    }
    if (onAdd != null) OutlinedTextField(
        value = value,
        onValueChange = { value = it; invalid = false },
        singleLine = true,
        isError = invalid,
        placeholder = { Text("example.com", color = Ink600) },
        supportingText = if (invalid) {
            { Text(stringResource(R.string.domain_invalid), style = MaterialTheme.typography.bodySmall) }
        } else {
            null
        },
        trailingIcon = { QuietButton(stringResource(R.string.q_denylist_add), submit) },
        shape = ControlShape,
        colors = fieldColors(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { submit() }),
        modifier = Modifier.fillMaxWidth(),
    )
    if (items.isNotEmpty()) {
        if (onAdd != null) Spacer(Modifier.height(12.dp))
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            items.forEach { domain ->
                Row(
                    Modifier.clip(PillShape).background(Brand50).padding(start = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f, fill = false).padding(vertical = 6.dp)) {
                        Text(domain, style = MaterialTheme.typography.labelMedium, color = Brand800)
                        note(domain)?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = Gold800) }
                    }
                    IconButton(onClick = { onRemove(domain) }) {
                        Icon(
                            Icons.Rounded.Close,
                            contentDescription = stringResource(R.string.q_denylist_remove, domain),
                            tint = Ink600,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }
            }
        }
    }
}
