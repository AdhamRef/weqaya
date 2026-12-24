package com.weqaya.protect.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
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
import com.weqaya.protect.ui.questionnaire.ALWAYS_BLOCKED_APPS
import com.weqaya.protect.ui.questionnaire.QUESTIONNAIRE_APPS
import com.weqaya.protect.ui.questionnaire.normalizeDomain
import com.weqaya.protect.ui.theme.Alert50
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.theme.Alert700
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Gold800
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.ui.theme.Surface

/*
  The blocking controls, shared by sign-up and the "الحجب" tab so that a choice
  looks the same the day it's made and the day it's changed.
*/

/** Where the apps' real logos come from. */
interface AppLogos {
    /** Already here, so nothing flickers when a page is opened again. */
    fun ready(id: String): ImageBitmap?

    /** Null when it can't be had: the tile then shows the name alone. */
    suspend fun load(id: String): ImageBitmap?
}

val LocalAppLogos = staticCompositionLocalOf<AppLogos> {
    object : AppLogos {
        override fun ready(id: String): ImageBitmap? = null
        override suspend fun load(id: String): ImageBitmap? = null
    }
}

/**
 * An app as a tile, by its real logo: tap to block. Blocked = red ring and badge, plus the
 * word. [held] = locked for good: a padlock, in the green of a promise kept.
 */
@Composable
fun AppTile(
    id: String,
    label: String,
    blocked: Boolean,
    /** Null when there's nothing to choose. */
    onToggle: (() -> Unit)?,
    modifier: Modifier = Modifier,
    /** Replaces the word "blocked" when there is more to say, e.g. a pending request. */
    note: String? = null,
    held: Boolean = false,
) {
    val bg by animateColorAsState(if (held) Mint50 else if (blocked) Alert50 else Surface, label = "tile")
    val word = stringResource(if (held) R.string.app_held else if (blocked) R.string.app_blocked else R.string.app_allowed)
    Column(
        modifier
            .clip(ControlShape)
            .background(bg)
            .border(BorderStroke(1.5.dp, if (held) Mint300 else if (blocked) Alert500 else Ink200), ControlShape)
            .then(
                if (onToggle != null) {
                    Modifier
                        .toggleable(blocked, role = Role.Checkbox) { onToggle() }
                        .semantics { stateDescription = listOfNotNull(word, note).joinToString("، ") }
                } else {
                    Modifier.semantics(mergeDescendants = true) {}
                },
            )
            .padding(horizontal = 6.dp, vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        AppLogo(id, badge = if (held) Icons.Rounded.Lock else if (blocked) Icons.Rounded.Block else null, badgeTint = if (held) Mint700 else Alert700)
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
            color = if (held) Mint700 else if (note != null) Gold800 else if (blocked) Alert700 else Ink600,
            textAlign = TextAlign.Center,
        )
    }
}

/** The logo with its badge. Takes no room at all when the app's own logo can't be had. */
@Composable
private fun AppLogo(id: String, badge: ImageVector?, badgeTint: Color) {
    val logos = LocalAppLogos.current
    var image by remember(id) { mutableStateOf(logos.ready(id)) }
    var missing by remember(id) { mutableStateOf(false) }
    LaunchedEffect(id) {
        if (image == null) {
            image = logos.load(id)
            missing = image == null
        }
    }
    if (missing) return
    Box {
        val shape = RoundedCornerShape(11.dp)
        val logo = image
        if (logo == null) {
            Box(Modifier.size(42.dp).clip(shape).background(Ink100))
        } else {
            Image(
                logo,
                contentDescription = null,
                filterQuality = FilterQuality.High,
                contentScale = ContentScale.Fit,
                modifier = Modifier.size(42.dp).clip(shape).background(Color.White),
            )
        }
        if (badge != null) {
            Box(
                Modifier.align(Alignment.BottomEnd).offset(x = 6.dp, y = 6.dp)
                    .size(22.dp).clip(CircleShape).background(Surface).padding(if (badge == Icons.Rounded.Lock) 4.dp else 1.5.dp),
            ) {
                Icon(badge, contentDescription = null, tint = badgeTint)
            }
        }
    }
    Spacer(Modifier.height(8.dp))
}

/** The apps nobody has to decide about: shown like the rest, with a lock instead of a choice. */
@Composable
fun AlwaysBlockedApps() {
    SectionTitle(stringResource(R.string.apps_always_title), desc = stringResource(R.string.apps_always_body))
    TileGrid(QUESTIONNAIRE_APPS.filter { it.id in ALWAYS_BLOCKED_APPS }, columns = 4) { app, modifier ->
        AppTile(app.id, app.label, blocked = true, onToggle = null, modifier, held = true)
    }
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
