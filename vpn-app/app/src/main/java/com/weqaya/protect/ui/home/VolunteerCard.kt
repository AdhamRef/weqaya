package com.weqaya.protect.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.StatusPill
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.ui.theme.Mint200
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.volunteer.WAYS

/** The invitation to volunteer. Tapping a way to help opens the form with it picked. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun VolunteerCard(onVolunteer: (String?) -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .clip(CardShape)
            .background(Mint50)
            .border(1.dp, Mint200, CardShape)
            .padding(horizontal = 20.dp, vertical = 22.dp),
    ) {
        StatusPill(stringResource(R.string.volunteer_title), Icons.Rounded.VolunteerActivism, fg = Mint700, bg = Surface)
        Spacer(Modifier.height(12.dp))
        Text(
            stringResource(R.string.volunteer_headline),
            style = MaterialTheme.typography.headlineSmall,
            color = Brand800,
            modifier = Modifier.semantics { heading() },
        )
        Spacer(Modifier.height(4.dp))
        Text(stringResource(R.string.volunteer_body), style = MaterialTheme.typography.bodyLarge, color = Ink700)
        Spacer(Modifier.height(16.dp))
        Row(Modifier.height(IntrinsicSize.Min)) {
            Box(Modifier.width(4.dp).fillMaxHeight().clip(PillShape).background(Gold400))
            Spacer(Modifier.width(12.dp))
            Column {
                Text(stringResource(R.string.volunteer_hadith), style = MaterialTheme.typography.titleMedium, color = Brand800)
                Text(stringResource(R.string.volunteer_hadith_ref), style = MaterialTheme.typography.bodySmall, color = Ink600)
            }
        }
        Spacer(Modifier.height(18.dp))
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            WAYS.dropLast(1).forEach { way ->
                Row(
                    Modifier
                        .clip(PillShape)
                        .background(Surface)
                        .clickable(role = Role.Button) { onVolunteer(way.value) }
                        .heightIn(min = 48.dp)
                        .padding(horizontal = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(way.icon, contentDescription = null, tint = Mint700, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(stringResource(way.title), style = MaterialTheme.typography.labelLarge, color = Brand800)
                }
            }
        }
        Spacer(Modifier.height(18.dp))
        SecondaryButton(stringResource(R.string.volunteer_action), { onVolunteer(null) })
    }
}
