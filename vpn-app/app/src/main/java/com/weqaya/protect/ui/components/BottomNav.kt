package com.weqaya.protect.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.Devices
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Surface

/** The app's four places. Order is by how often a parent needs each. */
enum class Tab(val label: Int, val icon: ImageVector) {
    Home(R.string.tab_home, Icons.Rounded.Home),
    Blocking(R.string.tab_blocking, Icons.Rounded.Block),
    Devices(R.string.tab_devices, Icons.Rounded.Devices),
    Settings(R.string.settings_title, Icons.Rounded.Settings),
}

@Composable
fun BottomNav(current: Tab, onSelect: (Tab) -> Unit) {
    val shape = RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .softShadow(shape, 18.dp)
            .clip(shape)
            .background(Surface)
            .navigationBarsPadding()
            .padding(horizontal = 10.dp, vertical = 8.dp)
            .selectableGroup(),
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Tab.entries.forEach { tab ->
            val selected = tab == current
            val ink by animateColorAsState(if (selected) Brand500 else Ink500, label = "tab-ink")
            val plate by animateColorAsState(if (selected) Brand50 else Color.Transparent, label = "tab-plate")
            Column(
                Modifier
                    .weight(1f)
                    .clip(ControlShape)
                    .selectable(selected, role = Role.Tab) { onSelect(tab) }
                    .padding(vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(
                    Modifier.clip(PillShape).background(plate).padding(horizontal = 18.dp, vertical = 4.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(tab.icon, contentDescription = null, tint = ink, modifier = Modifier.size(24.dp))
                }
                Spacer(Modifier.height(3.dp))
                Text(stringResource(tab.label), style = MaterialTheme.typography.labelSmall, color = ink, maxLines = 1)
            }
        }
    }
}
