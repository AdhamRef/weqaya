package com.weqaya.protect.ui.setup

import androidx.annotation.StringRes
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Laptop
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.Router
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.HomeDevice
import com.weqaya.protect.domain.model.HomeMark
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.StatusPill
import com.weqaya.protect.ui.components.TileShape
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.arabic
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand200
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand700
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.ui.theme.Surface

/**
 * «احمِ البيت كله»: the other screens in the house, one row each. A tick is what the
 * person says, so it's navy, not the green that means "we see protection working".
 */
@Composable
internal fun HomeChecklist(
    state: SetupGuideUiState,
    onOpen: (Int) -> Unit,
    onMark: (HomeDevice, HomeMark?) -> Unit,
    onRetry: () -> Unit,
) {
    val marks = state.marks
    SectionTitle(stringResource(R.string.home_devices_title), desc = stringResource(R.string.home_devices_body))
    WeqayaCard(padding = 0.dp) {
        HomeDevice.entries.forEachIndexed { i, device ->
            if (i > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            DeviceRow(
                device = device,
                mark = marks?.get(device),
                // Couldn't be loaded: no ticks to show, and none to overwrite.
                canMark = marks != null,
                enabled = device !in state.saving,
                // An older server may not have every kind of guide.
                guides = device.guides.mapNotNull { kind ->
                    state.guides.indexOfFirst { it.device == kind }.takeIf { it >= 0 }?.let { it to state.guides[it].label }
                },
                onOpen = onOpen,
                onMark = { onMark(device, it) },
            )
        }
    }
    Spacer(Modifier.height(12.dp))
    when {
        marks == null -> Notice(stringResource(R.string.home_devices_load_failed), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad) {
            SecondaryButton(stringResource(R.string.action_retry), onRetry)
        }
        state.markFailed -> Notice(stringResource(R.string.home_devices_save_failed), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
        else -> Column(Modifier.padding(horizontal = 4.dp)) {
            val done = marks.count { it.value == HomeMark.Done }
            if (done > 0) {
                Text(
                    stringResource(
                        R.string.home_devices_count,
                        done.arabic(),
                        HomeDevice.entries.count { marks[it] != HomeMark.Absent }.arabic(),
                    ),
                    style = MaterialTheme.typography.titleMedium,
                    color = Brand800,
                )
            }
            Text(stringResource(R.string.home_devices_own_word), style = MaterialTheme.typography.bodyMedium, color = Ink600)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun DeviceRow(
    device: HomeDevice,
    mark: HomeMark?,
    canMark: Boolean,
    enabled: Boolean,
    /** Index in the list of guides, and its name. */
    guides: List<Pair<Int, String>>,
    onOpen: (Int) -> Unit,
    onMark: (HomeMark?) -> Unit,
) {
    val row = rowOf(device)
    val name = stringResource(row.name)
    val first = device == HomeDevice.Router
    Column(Modifier.fillMaxWidth().background(if (first) Brand50 else Surface).padding(16.dp)) {
        Row {
            IconTile(row.icon, background = if (first) Surface else Brand50)
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(name, style = MaterialTheme.typography.titleLarge, color = Brand800)
                    if (first && mark == null) StatusPill(stringResource(R.string.home_devices_start_here), fg = Brand700, bg = Brand100)
                }
                Text(stringResource(row.note), style = MaterialTheme.typography.bodyMedium, color = Ink600)
            }
        }
        if (mark != HomeMark.Absent && guides.isNotEmpty()) {
            Spacer(Modifier.height(10.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                guides.forEach { (index, label) ->
                    val steps = stringResource(R.string.home_device_guide_of, label)
                    Text(
                        if (guides.size > 1) steps else stringResource(R.string.home_device_open_guide),
                        style = MaterialTheme.typography.titleMedium,
                        color = Brand500,
                        modifier = Modifier
                            .clip(TileShape)
                            .background(if (first) Surface else Brand50)
                            .clickable(role = Role.Button) { onOpen(index) }
                            .semantics { contentDescription = steps }
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                    )
                }
            }
        }
        if (canMark) {
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Choice(R.string.home_device_done, name, mark == HomeMark.Done, enabled, Modifier.weight(1f)) {
                    onMark(if (it) HomeMark.Done else null)
                }
                Choice(R.string.home_device_absent, name, mark == HomeMark.Absent, enabled, Modifier.weight(1f)) {
                    onMark(if (it) HomeMark.Absent else null)
                }
            }
        }
    }
}

/** One of a row's two answers. Tapping it again takes it back. */
@Composable
private fun Choice(
    @StringRes text: Int,
    device: String,
    on: Boolean,
    enabled: Boolean,
    modifier: Modifier = Modifier,
    onChange: (Boolean) -> Unit,
) {
    val label = stringResource(text)
    val spoken = stringResource(R.string.home_device_choice_of, device, label)
    Row(
        modifier
            .clip(TileShape)
            .background(if (on) Brand100 else Surface)
            .border(1.5.dp, if (on) Brand500 else Brand200, TileShape)
            .toggleable(on, enabled = enabled, role = Role.Checkbox, onValueChange = onChange)
            .semantics { contentDescription = spoken }
            .heightIn(min = 48.dp)
            .padding(horizontal = 10.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (on) {
            Icon(Icons.Rounded.Check, contentDescription = null, tint = Brand700, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(6.dp))
        }
        Text(label, style = MaterialTheme.typography.titleMedium, color = if (on) Brand800 else Ink700, textAlign = TextAlign.Center)
    }
}

private class RowText(val icon: ImageVector, @StringRes val name: Int, @StringRes val note: Int)

private fun rowOf(device: HomeDevice) = when (device) {
    HomeDevice.Router -> RowText(Icons.Rounded.Router, R.string.home_device_router, R.string.home_device_router_note)
    HomeDevice.Phone -> RowText(Icons.Rounded.Smartphone, R.string.home_device_phone, R.string.home_device_phone_note)
    HomeDevice.Phones -> RowText(Icons.Rounded.PhoneAndroid, R.string.home_device_phones, R.string.home_device_phones_note)
    HomeDevice.Computer -> RowText(Icons.Rounded.Laptop, R.string.home_device_computer, R.string.home_device_computer_note)
    HomeDevice.Tv -> RowText(Icons.Rounded.Tv, R.string.home_device_tv, R.string.home_device_tv_note)
}
