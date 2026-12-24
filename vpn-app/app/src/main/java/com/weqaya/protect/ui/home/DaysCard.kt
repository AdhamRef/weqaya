package com.weqaya.protect.ui.home

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.MILESTONES
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink600

/** The days protection has run. A stop pauses it, and the card says so rather than taking days away. */
@Composable
fun DaysCard(total: Int, running: Boolean) {
    WeqayaCard {
        Row(Modifier.semantics(mergeDescendants = true) {}, verticalAlignment = Alignment.CenterVertically) {
            IconTile(Icons.Rounded.CalendarMonth)
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(stringResource(R.string.days_title), style = MaterialTheme.typography.bodyMedium, color = Ink600)
                Text(pluralStringResource(R.plurals.days, total, total), style = MaterialTheme.typography.titleLarge, color = Brand800)
                Text(
                    if (!running) stringResource(R.string.days_paused) else next(total) + " " + stringResource(R.string.days_kept),
                    style = MaterialTheme.typography.bodyMedium,
                    color = Ink600,
                )
            }
        }
    }
}

@Composable
private fun next(total: Int): String {
    val goal = MILESTONES.firstOrNull { it > total } ?: return stringResource(R.string.days_past)
    val left = goal - total
    val name = when (goal) {
        7 -> R.string.days_goal_7
        30 -> R.string.days_goal_30
        else -> R.string.days_goal_90
    }
    return stringResource(R.string.days_next, pluralStringResource(R.plurals.days, left, left), stringResource(name))
}
