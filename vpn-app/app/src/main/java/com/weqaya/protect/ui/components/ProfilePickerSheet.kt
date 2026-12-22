package com.weqaya.protect.ui.components

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.background
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint700

/**
 * Pick which protection this device uses.
 *
 * Reachable only from Settings, and only when the account holds more than one —
 * which is rare. The whole rest of the app is built as though there is exactly
 * one protection, because for nearly everyone there is.
 */
@Composable
fun ProfilePickerSheet(
    profiles: List<Profile>,
    selected: Profile?,
    onSelect: (Profile) -> Unit,
    onDismiss: () -> Unit,
) = AppSheet(onDismiss) {
    SheetTitle(stringResource(R.string.profiles_choose), stringResource(R.string.profiles_subtitle))
    profiles.forEach { profile ->
        val isSelected = profile.profileId == selected?.profileId
        ListRow(
            Icons.Rounded.Shield,
            profile.displayName,
            { onSelect(profile) },
            Modifier.clip(ControlShape).background(if (isSelected) Mint50 else Color.Transparent),
        ) {
            if (isSelected) Icon(Icons.Rounded.Check, contentDescription = null, tint = Mint700)
        }
        Spacer(Modifier.height(8.dp))
    }
}
