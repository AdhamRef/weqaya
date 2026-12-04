package com.weqaya.protect.ui.recustomize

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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.ui.components.LoadingDots
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Mint100
import com.weqaya.protect.ui.theme.Mint600
import com.weqaya.protect.ui.theme.Teal400
import com.weqaya.protect.ui.theme.Teal600

@Composable
fun RecustomizeScreen(
    profileId: String,
    onBack: () -> Unit,
    viewModel: RecustomizeViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    LaunchedEffect(profileId) { viewModel.load(profileId) }

    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
    ) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onBack) {
                Icon(
                    Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = stringResource(R.string.action_back),
                    tint = Ink500,
                )
            }
            Text(
                text = stringResource(R.string.recustomize_title),
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.primary,
            )
        }

        when {
            state.loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
            }

            state.settings == null || state.loadFailed -> Box(
                Modifier.fillMaxSize().padding(24.dp),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        stringResource(R.string.recustomize_load_failed),
                        color = Ink500,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(Modifier.height(12.dp))
                    OutlinedButton(onClick = viewModel::reload) {
                        Text(stringResource(R.string.recustomize_retry))
                    }
                }
            }

            else -> Editor(state.settings!!, state, viewModel)
        }
    }
}

@Composable
private fun Editor(
    settings: ProfileSettings,
    state: RecustomizeUiState,
    vm: RecustomizeViewModel,
) {
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp)
            .padding(bottom = 32.dp),
    ) {
        // Locked-protections reassurance, same as the website.
        LockedNotice()

        // 1 — Content categories.
        SectionCard(
            title = stringResource(R.string.recustomize_categories),
            desc = stringResource(R.string.recustomize_categories_desc),
        ) {
            ChipFlow {
                CATEGORIES.forEach { opt ->
                    val locked = opt.id in LOCKED_CATEGORIES
                    Chip(
                        label = opt.label,
                        active = locked || opt.id in settings.categories,
                        locked = locked,
                        onClick = { vm.toggleCategory(opt.id, opt.id !in settings.categories) },
                    )
                }
            }
        }

        // 2 — Block a specific app.
        SectionCard(
            title = stringResource(R.string.recustomize_apps),
            desc = stringResource(R.string.recustomize_apps_desc),
        ) {
            val visible = APP_SERVICES.filter {
                state.showAllApps || it.popular || it.id in settings.services
            }
            ChipFlow {
                visible.forEach { opt ->
                    Chip(
                        label = opt.label,
                        active = opt.id in settings.services,
                        locked = false,
                        onClick = { vm.toggleService(opt.id, opt.id !in settings.services) },
                    )
                }
            }
            val hidden = APP_SERVICES.size - visible.size
            if (hidden > 0 || state.showAllApps) {
                Spacer(Modifier.height(10.dp))
                RevealButton(
                    text = if (state.showAllApps) stringResource(R.string.recustomize_show_less)
                    else stringResource(R.string.recustomize_show_more_apps, hidden),
                    expanded = state.showAllApps,
                    onClick = vm::toggleAllApps,
                )
            }
        }

        // 3 — Child-safety controls. Safe search and bypass hardening are locked
        // on; YouTube restricted mode can be switched by the parent.
        SectionCard(
            title = stringResource(R.string.recustomize_controls),
            desc = stringResource(R.string.recustomize_controls_desc),
        ) {
            CONTROLS.forEach { c ->
                val locked = c.key in LOCKED_CONTROLS
                ToggleRow(
                    label = c.label,
                    description = c.description,
                    checked = locked || settings.control(c.key),
                    locked = locked,
                    onCheckedChange = { on -> vm.setControl(c.key, on) },
                )
            }
        }

        // 4 — Security.
        SectionCard(
            title = stringResource(R.string.recustomize_security),
            desc = stringResource(R.string.recustomize_security_desc),
        ) {
            SECURITY.filterNot { it.advanced }.forEach { opt ->
                val locked = opt.id in LOCKED_SECURITY
                ToggleRow(
                    label = opt.label,
                    description = opt.description,
                    checked = locked || settings.security[opt.id] == true,
                    locked = locked,
                    recommended = opt.recommended,
                    onCheckedChange = { vm.toggleSecurity(opt.id, it) },
                )
            }
        }

        // 6 — Always-blocked domains.
        SectionCard(
            title = stringResource(R.string.recustomize_denylist),
            desc = stringResource(R.string.recustomize_denylist_desc),
        ) {
            DomainEditor(
                items = settings.denylist,
                onAdd = { vm.addDomain(allow = false, raw = it) },
                onRemove = { vm.removeDomain(allow = false, domain = it) },
            )
        }

        // 7 — Always-allowed domains. Closed while committed: an allowed site
        // overrides every block, which would make it a way around the lock.
        if (!state.locked) {
        SectionCard(
            title = stringResource(R.string.recustomize_allowlist),
            desc = stringResource(R.string.recustomize_allowlist_desc),
        ) {
            DomainEditor(
                items = settings.allowlist,
                onAdd = { vm.addDomain(allow = true, raw = it) },
                onRemove = { vm.removeDomain(allow = true, domain = it) },
            )
        }
        }

        Spacer(Modifier.height(16.dp))
        Button(
            onClick = vm::save,
            enabled = !state.saving,
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = Color.White,
            ),
            modifier = Modifier.fillMaxWidth().height(56.dp),
        ) {
            if (state.saving) LoadingDots(color = Color.White)
            else Text(stringResource(R.string.recustomize_save), style = MaterialTheme.typography.labelLarge)
        }
        if (state.saved) {
            Spacer(Modifier.height(12.dp))
            Text(
                stringResource(R.string.recustomize_saved),
                color = Mint600,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
        if (state.saveFailed) {
            Spacer(Modifier.height(12.dp))
            Text(
                stringResource(R.string.recustomize_save_failed),
                color = MaterialTheme.colorScheme.error,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

/* ── Pieces ───────────────────────────────────────── */

@Composable
private fun LockedNotice() {
    Box(
        Modifier
            .fillMaxWidth()
            .padding(top = 12.dp)
            .clip(RoundedCornerShape(20.dp))
            .background(Mint100)
            .padding(16.dp),
    ) {
        Row(verticalAlignment = Alignment.Top) {
            Icon(Icons.Filled.Lock, contentDescription = null, tint = Mint600, modifier = Modifier.size(20.dp))
            Spacer(Modifier.size(10.dp))
            Text(
                text = stringResource(R.string.recustomize_locked_notice),
                style = MaterialTheme.typography.bodyMedium,
                color = Brand800,
            )
        }
    }
}

@Composable
private fun SectionCard(title: String, desc: String, content: @Composable () -> Unit) {
    Spacer(Modifier.height(12.dp))
    WeqayaCard {
        Text(title, style = MaterialTheme.typography.titleMedium, color = Brand800)
        Spacer(Modifier.height(2.dp))
        Text(desc, style = MaterialTheme.typography.bodySmall, color = Ink500)
        Spacer(Modifier.height(12.dp))
        content()
    }
}

@Composable
private fun RevealCard(title: String, desc: String, expanded: Boolean, onClick: () -> Unit) {
    Spacer(Modifier.height(12.dp))
    WeqayaCard {
        Row(
            Modifier.fillMaxWidth().clickable(onClick = onClick),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = Brand800)
                Text(desc, style = MaterialTheme.typography.bodySmall, color = Ink500)
            }
            Icon(
                Icons.Filled.ExpandMore,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
            )
        }
    }
}

@Composable
private fun RevealButton(text: String, expanded: Boolean, onClick: () -> Unit) {
    OutlinedButton(onClick = onClick, shape = RoundedCornerShape(999.dp)) {
        Icon(Icons.Filled.ExpandMore, contentDescription = null, tint = Teal600, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(6.dp))
        Text(text, color = Teal600, style = MaterialTheme.typography.bodyMedium)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ChipFlow(content: @Composable () -> Unit) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) { content() }
}

@Composable
private fun Chip(label: String, active: Boolean, locked: Boolean, onClick: () -> Unit) {
    val bg = if (active) Teal400 else MaterialTheme.colorScheme.surface
    val fg = if (active) Color.White else Ink500
    Row(
        Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(bg)
            .border(BorderStroke(1.5.dp, if (active) Teal400 else Ink200), RoundedCornerShape(999.dp))
            .clickable(enabled = !locked, onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (locked) {
            Icon(Icons.Filled.Lock, contentDescription = null, tint = fg, modifier = Modifier.size(14.dp))
            Spacer(Modifier.size(5.dp))
        } else if (active) {
            Icon(Icons.Filled.Check, contentDescription = null, tint = fg, modifier = Modifier.size(15.dp))
            Spacer(Modifier.size(5.dp))
        }
        Text(label, color = fg, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun ToggleRow(
    label: String,
    description: String?,
    checked: Boolean,
    locked: Boolean,
    recommended: Boolean = false,
    onCheckedChange: (Boolean) -> Unit,
) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(label, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurface)
                if (locked) {
                    Spacer(Modifier.size(6.dp))
                    Icon(Icons.Filled.Lock, contentDescription = null, tint = Mint600, modifier = Modifier.size(14.dp))
                } else if (recommended) {
                    Spacer(Modifier.size(6.dp))
                    Text(stringResource(R.string.recustomize_recommended), style = MaterialTheme.typography.labelSmall, color = Mint600)
                }
            }
            if (locked) {
                Text(stringResource(R.string.recustomize_locked), style = MaterialTheme.typography.bodySmall, color = Mint600)
            } else if (description != null) {
                Text(description, style = MaterialTheme.typography.bodySmall, color = Ink500)
            }
        }
        Spacer(Modifier.size(12.dp))
        Switch(
            checked = checked,
            onCheckedChange = if (locked) null else onCheckedChange,
            enabled = !locked,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = Mint600,
                disabledCheckedTrackColor = Mint600,
                disabledCheckedThumbColor = Color.White,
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
                placeholder = { Text("youtube.com") },
                shape = RoundedCornerShape(14.dp),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = {
                    onAdd(value); value = ""
                }),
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
                Text(stringResource(R.string.recustomize_add))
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
        items.forEach { d ->
            Row(
                Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant)
                    .padding(start = 12.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(d, style = MaterialTheme.typography.bodyMedium, color = Brand800)
                Spacer(Modifier.size(4.dp))
                IconButton(onClick = { onRemove(d) }, modifier = Modifier.size(22.dp)) {
                    Icon(Icons.Filled.Close, contentDescription = null, tint = Ink500, modifier = Modifier.size(16.dp))
                }
            }
        }
    }
}
