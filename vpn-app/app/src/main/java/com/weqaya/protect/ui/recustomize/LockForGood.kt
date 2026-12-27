package com.weqaya.protect.ui.recustomize

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.ui.components.CheckRow
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.arabic
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink600

/**
 * Offers to lock this page's blocks for good. Not there until something is blocked
 * and saved: there would be nothing to lock.
 */
@Composable
fun LockCard(kind: BlockItem.Kind, state: RecustomizeUiState, actions: BlockingActions) {
    val open = state.lockable(kind)
    val locked = state.locks.count { it.kind == kind }
    if (open.isEmpty() && locked == 0) return
    WeqayaCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconTile(Icons.Rounded.Lock)
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(stringResource(R.string.lock_title), style = MaterialTheme.typography.titleMedium, color = Brand800)
                Text(
                    if (locked > 0) stringResource(R.string.lock_count, locked.arabic()) else stringResource(R.string.lock_sub),
                    style = MaterialTheme.typography.bodySmall,
                    color = Ink600,
                )
            }
        }
        if (open.isNotEmpty()) {
            Spacer(Modifier.height(12.dp))
            SecondaryButton(stringResource(R.string.lock_choose), { actions.onOpenLock(kind, null) })
        }
    }
    Spacer(Modifier.height(18.dp))
}

/**
 * Choose, tick that it can't be undone, lock. Nothing is chosen for them and the tick
 * is never set: this one can't be taken back by tapping again.
 */
@Composable
fun LockContent(lock: Locking, items: List<BlockItem>, actions: BlockingActions, onClose: () -> Unit) {
    SheetTitle(stringResource(R.string.lock_sheet_title), stringResource(R.string.lock_sheet_body))
    items.forEach { item ->
        CheckRow(labelOf(item), item in lock.chosen) { actions.onChooseLock(item) }
    }
    Spacer(Modifier.height(12.dp))
    Notice(stringResource(R.string.lock_warning), Icons.Rounded.Lock, tone = NoticeTone.Next)
    Spacer(Modifier.height(4.dp))
    CheckRow(stringResource(R.string.lock_understood), lock.understood, onChange = actions.onUnderstand)
    if (lock.failed) {
        Spacer(Modifier.height(8.dp))
        Notice(stringResource(R.string.lock_failed), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
    }
    Spacer(Modifier.height(14.dp))
    GradientButton(stringResource(R.string.lock_confirm), actions.onLock, enabled = lock.ready, loading = lock.busy)
    SecondaryButton(stringResource(R.string.settings_cancel), onClose, Modifier.fillMaxWidth().padding(top = 10.dp))
}
