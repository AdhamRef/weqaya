package com.weqaya.protect.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.Teal50
import com.weqaya.protect.ui.theme.Teal600

/** Short answers side by side, for a question a tap can answer. [options] are ids and their words. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Chips(options: List<Pair<String, Int>>, picked: Set<String>, onPick: (String) -> Unit, many: Boolean = false) {
    FlowRow(
        if (many) Modifier.fillMaxWidth() else Modifier.fillMaxWidth().selectableGroup(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        options.forEach { (id, label) ->
            val on = id in picked
            val shape = Modifier
                .clip(ControlShape)
                .background(if (on) Teal50 else Surface)
                .border(if (on) 2.dp else 1.dp, if (on) Teal600 else Ink200, ControlShape)
            val tap = if (many) shape.toggleable(on, role = Role.Checkbox) { onPick(id) }
            else shape.selectable(on, role = Role.RadioButton) { onPick(id) }
            Text(
                stringResource(label),
                style = MaterialTheme.typography.bodyLarge,
                fontWeight = if (on) FontWeight.Bold else FontWeight.Normal,
                color = Brand800,
                modifier = tap.heightIn(min = 48.dp).wrapContentHeight().padding(horizontal = 16.dp, vertical = 8.dp),
            )
        }
    }
}
