package com.weqaya.protect.ui.recustomize

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.FileDownloadOff
import androidx.compose.material.icons.rounded.GppBad
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.BlockItem.Kind
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.ui.components.AppSheet
import com.weqaya.protect.ui.components.AppTile
import com.weqaya.protect.ui.components.ConfirmContent
import com.weqaya.protect.ui.components.DomainEditor
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.MascotMessage
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.ScreenHeader
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.components.SwitchRow
import com.weqaya.protect.ui.components.TileGrid
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.login.HELP_URL
import com.weqaya.protect.ui.questionnaire.QUESTIONNAIRE_APPS
import com.weqaya.protect.ui.questionnaire.appsCoveredBy
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.util.formatDuration

/** The editor in four short pages instead of one very long one. */
enum class BlockingPage(val label: Int) {
    Content(R.string.blocking_tab_content),
    Apps(R.string.blocking_tab_apps),
    Sites(R.string.blocking_tab_sites),
    Safety(R.string.blocking_tab_safety),
}

private const val FIRST_APPS = 12

private val CATEGORY_ICONS: Map<String, ImageVector> = mapOf(
    "porn" to Icons.Rounded.GppBad,
    "gambling" to Icons.Rounded.Casino,
    "dating" to Icons.Rounded.FavoriteBorder,
    "piracy" to Icons.Rounded.FileDownloadOff,
    "social-networks" to Icons.AutoMirrored.Rounded.Chat,
    "gaming" to Icons.Rounded.SportsEsports,
    "video-streaming" to Icons.Rounded.Movie,
)

private val APP_ICONS: Map<String, ImageVector> = QUESTIONNAIRE_APPS.associate { it.id to it.icon }

data class BlockingActions(
    val onRetry: () -> Unit = {},
    val onCategory: (String, Boolean) -> Unit = { _, _ -> },
    val onApp: (String, Boolean) -> Unit = { _, _ -> },
    val onAllApps: () -> Unit = {},
    val onControl: (String, Boolean) -> Unit = { _, _ -> },
    val onSecurity: (String, Boolean) -> Unit = { _, _ -> },
    /** First argument: true for the always-allowed list. */
    val onAddDomain: (Boolean, String) -> Unit = { _, _ -> },
    val onRemoveDomain: (Boolean, String) -> Unit = { _, _ -> },
    val onSave: () -> Unit = {},
    val onSupport: () -> Unit = {},
    val onRequestOff: () -> Unit = {},
    val onKeepBlock: () -> Unit = {},
    val onFinishOff: () -> Unit = {},
)

@Composable
fun RecustomizeScreen(viewModel: RecustomizeViewModel = hiltViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    var leaving by rememberSaveable { mutableStateOf(false) }
    val dispatcher = LocalOnBackPressedDispatcherOwner.current?.onBackPressedDispatcher

    // Back drops this tab, and unsaved choices with it — so ask. Switching tabs
    // keeps them, and needs no question.
    BackHandler(enabled = state.dirty) { leaving = true }

    val actions = BlockingActions(
        onRetry = viewModel::reload,
        onCategory = viewModel::toggleCategory,
        onApp = viewModel::toggleService,
        onAllApps = viewModel::toggleAllApps,
        onControl = viewModel::setControl,
        onSecurity = viewModel::toggleSecurity,
        onAddDomain = viewModel::addDomain,
        onRemoveDomain = viewModel::removeDomain,
        onSave = viewModel::save,
        onSupport = {
            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(HELP_URL))) }
        },
        onRequestOff = viewModel::requestOff,
        onKeepBlock = viewModel::keepBlock,
        onFinishOff = viewModel::finishOff,
    )
    BlockingContent(state, actions)

    state.asking?.let { item ->
        AppSheet(onDismiss = viewModel::closeAsk) { SwitchOffContent(item, state, actions) }
    }

    if (leaving) {
        // Resolved — saved, or discarded: carry on with the Back they asked for.
        LaunchedEffect(state.dirty) {
            if (!state.dirty) {
                leaving = false
                dispatcher?.onBackPressed()
            }
        }
        AppSheet(onDismiss = { leaving = false }) {
            ConfirmContent(
                title = stringResource(R.string.recustomize_leave_title),
                body = stringResource(R.string.recustomize_leave_body),
                confirm = stringResource(R.string.recustomize_save),
                cancel = stringResource(R.string.recustomize_discard),
                onConfirm = viewModel::save,
                onCancel = viewModel::discard,
                busy = state.saving,
            )
            if (state.saveFailed) {
                Spacer(Modifier.height(12.dp))
                Notice(stringResource(R.string.recustomize_save_failed), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
            }
        }
    }
}

@Composable
fun BlockingContent(state: RecustomizeUiState, actions: BlockingActions, initialPage: BlockingPage = BlockingPage.Content) {
    var page by rememberSaveable { mutableStateOf(initialPage) }
    val settings = state.settings

    Column(Modifier.fillMaxSize().background(Canvas).imePadding()) {
        ScreenHeader(stringResource(R.string.recustomize_title))
        when {
            state.loading -> MascotMessage(Mood.Focus, stringResource(R.string.recustomize_loading), Modifier.weight(1f))
            settings == null || state.loadFailed -> MascotMessage(
                Mood.Worried,
                stringResource(R.string.recustomize_load_failed),
                Modifier.weight(1f),
                action = stringResource(R.string.recustomize_retry),
                onAction = actions.onRetry,
            )
            else -> {
                PageTabs(page) { page = it }
                // Keyed by page, so each one opens at its own top.
                androidx.compose.runtime.key(page) {
                    Column(
                        Modifier
                            .weight(1f)
                            .verticalScroll(rememberScrollState())
                            .padding(horizontal = Gutter)
                            .padding(top = 18.dp, bottom = 28.dp),
                    ) {
                        when (page) {
                            BlockingPage.Content -> ContentPage(state, settings, actions)
                            BlockingPage.Apps -> AppsPage(state, settings, actions)
                            BlockingPage.Sites -> SitesPage(state, settings, actions)
                            BlockingPage.Safety -> SafetyPage(state, settings, actions)
                        }
                    }
                }
                SaveBar(state, actions.onSave)
            }
        }
    }
}

@Composable
private fun PageTabs(current: BlockingPage, onSelect: (BlockingPage) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .padding(horizontal = Gutter)
            .clip(PillShape)
            .background(Ink200.copy(alpha = 0.7f))
            .padding(4.dp)
            .selectableGroup(),
    ) {
        BlockingPage.entries.forEach { page ->
            val selected = page == current
            Box(
                Modifier
                    // The longest label gets the room it needs at large font sizes.
                    .weight(if (page == BlockingPage.Apps) 1.3f else 1f)
                    .clip(PillShape)
                    .background(if (selected) Surface else Color.Transparent)
                    .selectable(selected, role = Role.Tab) { onSelect(page) }
                    .padding(vertical = 11.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    stringResource(page.label),
                    style = MaterialTheme.typography.labelMedium,
                    color = if (selected) Brand500 else Ink600,
                    textAlign = TextAlign.Center,
                    maxLines = 1,
                    softWrap = false,
                )
            }
        }
    }
}

@Composable
private fun ContentPage(state: RecustomizeUiState, settings: ProfileSettings, actions: BlockingActions) {
    WeqayaCard(padding = 0.dp) {
        CATEGORIES.forEach { c ->
            val locked = c.id in LOCKED_CATEGORIES
            SwitchRow(
                title = c.label,
                subtitle = c.description,
                icon = CATEGORY_ICONS[c.id],
                checked = locked || c.id in settings.categories,
                locked = locked,
                note = offNote(state, BlockItem(Kind.Category, c.id)),
                onChange = { actions.onCategory(c.id, it) },
            )
        }
    }
}

@Composable
private fun AppsPage(state: RecustomizeUiState, settings: ProfileSettings, actions: BlockingActions) {
    val showAll = state.showAllApps
    Text(
        stringResource(R.string.recustomize_apps_desc),
        style = MaterialTheme.typography.bodyMedium,
        color = Ink600,
        modifier = Modifier.padding(start = 4.dp, bottom = 14.dp),
    )
    val visible = APP_SERVICES.filterIndexed { i, app -> showAll || i < FIRST_APPS || app.id in settings.services }
    val covered = appsCoveredBy(settings.categories)
    if (covered.isNotEmpty()) {
        Notice(stringResource(R.string.recustomize_apps_covered), Icons.Rounded.Info)
        Spacer(Modifier.height(14.dp))
    }
    TileGrid(visible) { app, modifier ->
        val inCategory = app.id in covered
        val blocked = app.id in settings.services
        AppTile(
            app.id,
            app.label,
            APP_ICONS[app.id] ?: Icons.Rounded.Apps,
            inCategory || blocked,
            { if (!inCategory) actions.onApp(app.id, !blocked) },
            modifier,
            // No room for the time left on a tile; the sheet it opens says it.
            note = state.waitLeft(BlockItem(Kind.App, app.id))?.takeIf { !inCategory }?.let { left ->
                stringResource(if (left > 0) R.string.off_tile_waiting else R.string.off_tile_ready)
            },
        )
    }
    if (visible.size < APP_SERVICES.size || showAll) {
        QuietButton(
            stringResource(if (showAll) R.string.recustomize_show_less else R.string.q_apps_show_more),
            actions.onAllApps,
            Modifier.fillMaxWidth().padding(top = 6.dp),
        )
    }
}

@Composable
private fun SitesPage(state: RecustomizeUiState, settings: ProfileSettings, actions: BlockingActions) {
    SectionTitle(stringResource(R.string.recustomize_denylist), desc = stringResource(R.string.recustomize_denylist_desc))
    DomainEditor(
        settings.denylist,
        { actions.onAddDomain(false, it) },
        { actions.onRemoveDomain(false, it) },
        note = { offNote(state, BlockItem(Kind.Site, it)) },
    )

    // Closed while committed: an allowed site overrides every block, which would
    // make it a way around the lock.
    Spacer(Modifier.height(30.dp))
    if (state.locked) {
        Notice(stringResource(R.string.recustomize_allowlist_locked), Icons.Rounded.Lock) {
            SecondaryButton(stringResource(R.string.settings_support), actions.onSupport)
        }
    } else {
        SectionTitle(stringResource(R.string.recustomize_allowlist), desc = stringResource(R.string.recustomize_allowlist_desc))
        DomainEditor(settings.allowlist, { actions.onAddDomain(true, it) }, { actions.onRemoveDomain(true, it) })
    }
}

@Composable
private fun SafetyPage(state: RecustomizeUiState, settings: ProfileSettings, actions: BlockingActions) {
    SectionTitle(stringResource(R.string.recustomize_controls))
    WeqayaCard(padding = 0.dp) {
        CONTROLS.forEach { c ->
            val locked = c.key in LOCKED_CONTROLS
            SwitchRow(
                title = c.label,
                subtitle = c.description,
                checked = locked || settings.control(c.key),
                locked = locked,
                note = offNote(state, BlockItem(Kind.Control, c.key)),
                onChange = { actions.onControl(c.key, it) },
            )
        }
    }
    Spacer(Modifier.height(26.dp))
    SectionTitle(stringResource(R.string.recustomize_security), desc = stringResource(R.string.recustomize_security_desc))
    WeqayaCard(padding = 0.dp) {
        SECURITY.filterNot { it.advanced }.forEach { o ->
            val locked = o.id in LOCKED_SECURITY
            SwitchRow(
                title = o.label,
                subtitle = o.description,
                checked = locked || settings.security[o.id] == true,
                locked = locked,
                recommended = o.recommended,
                note = offNote(state, BlockItem(Kind.Security, o.id)),
                onChange = { actions.onSecurity(o.id, it) },
            )
        }
    }
}

/** What a row says while a request to switch it off is pending. */
@Composable
private fun offNote(state: RecustomizeUiState, item: BlockItem): String? = state.waitLeft(item)?.let { left ->
    if (left > 0) stringResource(R.string.off_waiting, formatDuration(left)) else stringResource(R.string.off_ready)
}

private fun labelOf(item: BlockItem): String = when (item.kind) {
    Kind.Category -> CATEGORIES.firstOrNull { it.id == item.id }?.label
    Kind.App -> APP_SERVICES.firstOrNull { it.id == item.id }?.label
    Kind.Control -> CONTROLS.firstOrNull { it.key == item.id }?.label
    Kind.Security -> SECURITY.firstOrNull { it.id == item.id }?.label
    Kind.Site -> null
} ?: item.id

/** Switching a saved block off while committed: ask, wait, or confirm. */
@Composable
fun SwitchOffContent(item: BlockItem, state: RecustomizeUiState, actions: BlockingActions) {
    val left = state.waitLeft(item)
    // Isolated, so a Latin name can't reorder the Arabic around it.
    val name = "\u2068${labelOf(item)}\u2069"
    val isBlock = item.kind != Kind.Control && item.kind != Kind.Security
    when {
        left == null -> ConfirmContent(
            title = stringResource(if (isBlock) R.string.off_request_title_block else R.string.off_request_title, name),
            body = stringResource(R.string.off_request_body),
            confirm = stringResource(R.string.stop_request_confirm),
            cancel = stringResource(R.string.settings_stay),
            onConfirm = actions.onRequestOff,
            onCancel = actions.onKeepBlock,
            busy = state.askBusy,
        )
        left > 0 -> {
            SheetTitle(stringResource(R.string.off_pending_title, name), stringResource(R.string.stop_pending, formatDuration(left)))
            GradientButton(stringResource(R.string.stop_cancel), actions.onKeepBlock, loading = state.askBusy)
        }
        else -> {
            SheetTitle(stringResource(R.string.stop_ready_title), stringResource(R.string.off_ready_body, name))
            GradientButton(stringResource(R.string.settings_stay), actions.onKeepBlock, loading = state.askBusy)
            QuietButton(stringResource(R.string.off_now), actions.onFinishOff, Modifier.fillMaxWidth().padding(top = 6.dp))
        }
    }
    state.askMessage?.let {
        Spacer(Modifier.height(12.dp))
        Notice(stringResource(it), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
    }
}

/**
 * Pinned under the list and only there when it means something: a save button at
 * the end of a long page is one people never reach.
 */
@Composable
private fun SaveBar(state: RecustomizeUiState, onSave: () -> Unit) {
    AnimatedVisibility(state.dirty || state.saving || state.saved || state.saveFailed) {
        Column(
            Modifier
                .fillMaxWidth()
                .background(Surface)
                .padding(horizontal = Gutter, vertical = 14.dp)
                .semantics { liveRegion = LiveRegionMode.Polite },
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (state.saveFailed) {
                Notice(stringResource(R.string.recustomize_save_failed), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
            }
            if (state.dirty && state.blocksLocked) {
                Text(stringResource(R.string.off_save_note), style = MaterialTheme.typography.bodyMedium, color = Ink600)
            }
            if (state.dirty || state.saving) {
                GradientButton(stringResource(R.string.recustomize_save), onSave, loading = state.saving)
            } else if (state.saved) {
                Notice(stringResource(R.string.recustomize_saved), Icons.Rounded.CheckCircle, tone = NoticeTone.Good)
            }
        }
    }
}
