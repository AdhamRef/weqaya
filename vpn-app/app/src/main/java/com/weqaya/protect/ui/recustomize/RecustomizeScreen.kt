package com.weqaya.protect.ui.recustomize

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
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
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.BlockItem.Kind
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.ui.components.AlwaysBlockedApps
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
import com.weqaya.protect.ui.questionnaire.ALWAYS_BLOCKED_APPS
import com.weqaya.protect.ui.questionnaire.appsCoveredBy
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.util.formatDuration
import com.weqaya.protect.util.rememberOnResume

/** The editor in five short pages instead of one very long one. */
enum class BlockingPage(val label: Int, /** What can be locked for good here. */ val kind: Kind? = null) {
    Content(R.string.blocking_tab_content, Kind.Category),
    Apps(R.string.blocking_tab_apps, Kind.App),
    Sites(R.string.blocking_tab_sites, Kind.Site),
    Safety(R.string.blocking_tab_safety),
    Ads(R.string.blocking_tab_ads);

    companion object {
        /** Google Play forbids VPN apps that block ads, so its build has no such page. */
        val shown = if (BuildConfig.HARD_LOCK) entries.toList() else entries - Ads
    }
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

data class BlockingActions(
    val onRetry: () -> Unit = {},
    val onCategory: (String, Boolean) -> Unit = { _, _ -> },
    val onApp: (String, Boolean) -> Unit = { _, _ -> },
    val onAllApps: () -> Unit = {},
    val onControl: (String, Boolean) -> Unit = { _, _ -> },
    val onSecurity: (String, Boolean) -> Unit = { _, _ -> },
    val onAdvanced: () -> Unit = {},
    val onBlocklist: (String, Boolean) -> Unit = { _, _ -> },
    val onNative: (String, Boolean) -> Unit = { _, _ -> },
    val onDisguised: (Boolean) -> Unit = {},
    val onAffiliate: (Boolean) -> Unit = {},
    /** First argument: true for the always-allowed list. */
    val onAddDomain: (Boolean, String) -> Unit = { _, _ -> },
    val onRemoveDomain: (Boolean, String) -> Unit = { _, _ -> },
    val onSave: () -> Unit = {},
    val onSupport: () -> Unit = {},
    val onRequestOff: () -> Unit = {},
    val onKeepBlock: () -> Unit = {},
    val onFinishOff: () -> Unit = {},
    val onOpenLock: (Kind, BlockItem?) -> Unit = { _, _ -> },
    val onChooseLock: (BlockItem) -> Unit = {},
    val onUnderstand: (Boolean) -> Unit = {},
    val onLock: () -> Unit = {},
    /** Write to us about opening a locked block, by name. */
    val onAskToOpen: (String) -> Unit = {},
)

@Composable
fun RecustomizeScreen(
    /** With a first line already written, or none. */
    onOpenContact: (String?) -> Unit,
    viewModel: RecustomizeViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    rememberOnResume { viewModel.refresh() }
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
        onAdvanced = viewModel::toggleAdvanced,
        onBlocklist = viewModel::toggleBlocklist,
        onNative = viewModel::toggleNative,
        onDisguised = viewModel::setDisguisedTrackers,
        onAffiliate = viewModel::setAllowAffiliate,
        onAddDomain = viewModel::addDomain,
        onRemoveDomain = viewModel::removeDomain,
        onSave = viewModel::save,
        onSupport = { onOpenContact(null) },
        onRequestOff = viewModel::requestOff,
        onKeepBlock = viewModel::keepBlock,
        onFinishOff = viewModel::finishOff,
        onOpenLock = viewModel::openLock,
        onChooseLock = viewModel::chooseLock,
        onUnderstand = viewModel::understandLock,
        onLock = viewModel::lockForGood,
        onAskToOpen = { name ->
            viewModel.closeAsk()
            onOpenContact(context.getString(R.string.lock_ask_draft, name))
        },
    )
    BlockingContent(state, actions)

    state.asking?.let { item ->
        AppSheet(onDismiss = viewModel::closeAsk) { SwitchOffContent(item, state, actions) }
    }

    state.locking?.let { lock ->
        AppSheet(onDismiss = viewModel::closeLock) { LockContent(lock, state.lockable(lock.kind), actions, viewModel::closeLock) }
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
                            BlockingPage.Ads -> if (BuildConfig.HARD_LOCK) AdsPage(settings, actions)
                        }
                    }
                }
                SaveBar(state, page.kind, actions)
            }
        }
    }
}

@Composable
private fun PageTabs(current: BlockingPage, onSelect: (BlockingPage) -> Unit) {
    BoxWithConstraints(
        Modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp)
            .clip(PillShape)
            .background(Ink200.copy(alpha = 0.7f)),
    ) {
        // Fills the row; with large text it slides instead of cutting a name short.
        Row(
            Modifier
                .horizontalScroll(rememberScrollState())
                .widthIn(min = maxWidth)
                .padding(4.dp)
                .selectableGroup(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
        BlockingPage.shown.forEach { page ->
            val selected = page == current
            Box(
                Modifier
                    .clip(PillShape)
                    .background(if (selected) Surface else Color.Transparent)
                    .selectable(selected, role = Role.Tab) { onSelect(page) }
                    .padding(horizontal = 10.dp, vertical = 11.dp),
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
}

@Composable
private fun ContentPage(state: RecustomizeUiState, settings: ProfileSettings, actions: BlockingActions) {
    LockCard(Kind.Category, state, actions)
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
    LockCard(Kind.App, state, actions)
    SectionTitle(stringResource(R.string.apps_choose_title), desc = stringResource(R.string.recustomize_apps_desc))
    val choosable = APP_SERVICES.filter { it.id !in ALWAYS_BLOCKED_APPS }
    val visible = choosable.filterIndexed { i, app -> showAll || i < FIRST_APPS || app.id in settings.services }
        // What is locked for good comes last: there is nothing left to choose.
        .sortedBy { BlockItem(Kind.App, it.id) in state.locks }
    val covered = appsCoveredBy(settings.categories)
    if (covered.isNotEmpty()) {
        Notice(stringResource(R.string.recustomize_apps_covered), Icons.Rounded.Info)
        Spacer(Modifier.height(14.dp))
    }
    TileGrid(visible) { app, modifier ->
        val inCategory = app.id in covered
        val blocked = app.id in settings.services
        val held = BlockItem(Kind.App, app.id) in state.locks
        AppTile(
            app.id,
            app.label,
            inCategory || blocked,
            { if (!inCategory) actions.onApp(app.id, !blocked) },
            modifier,
            // No room for the time left on a tile; the sheet it opens says it.
            note = if (held) stringResource(R.string.lock_note) else state.waitLeft(BlockItem(Kind.App, app.id))?.takeIf { !inCategory }?.let { left ->
                stringResource(if (left > 0) R.string.off_tile_waiting else R.string.off_tile_ready)
            },
            held = held,
        )
    }
    if (visible.size < choosable.size || showAll) {
        QuietButton(
            stringResource(if (showAll) R.string.recustomize_show_less else R.string.q_apps_show_more),
            actions.onAllApps,
            Modifier.fillMaxWidth().padding(top = 6.dp),
        )
    }
    Spacer(Modifier.height(26.dp))
    AlwaysBlockedApps()
}

@Composable
private fun SitesPage(state: RecustomizeUiState, settings: ProfileSettings, actions: BlockingActions) {
    LockCard(Kind.Site, state, actions)
    SectionTitle(stringResource(R.string.recustomize_denylist), desc = stringResource(R.string.recustomize_denylist_desc))
    DomainEditor(
        settings.denylist,
        { actions.onAddDomain(false, it) },
        { actions.onRemoveDomain(false, it) },
        note = { offNote(state, BlockItem(Kind.Site, it)) },
    )

    if (settings.allowlist.isNotEmpty()) {
        Spacer(Modifier.height(30.dp))
        SectionTitle(stringResource(R.string.recustomize_allowlist), desc = stringResource(R.string.recustomize_allowlist_desc))
        DomainEditor(settings.allowlist, null, { actions.onRemoveDomain(true, it) })
    }

    // Only support adds these, and the server ignores anyone else: an allowed site
    // overrides every block, which would make it a way around the lock.
    Spacer(Modifier.height(30.dp))
    Notice(stringResource(R.string.recustomize_allowlist_locked), Icons.Rounded.Lock) {
        SecondaryButton(stringResource(R.string.settings_support), actions.onSupport)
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
    SecurityRows(SECURITY.filterNot { it.advanced }, state, settings, actions)
    val advanced = SECURITY.filter { it.advanced }
    QuietButton(
        if (state.showAdvanced) stringResource(R.string.recustomize_show_less)
        else stringResource(R.string.recustomize_more_security, advanced.count { settings.security[it.id] == true }, advanced.size),
        actions.onAdvanced,
        Modifier.fillMaxWidth().padding(vertical = 6.dp),
    )
    if (state.showAdvanced) SecurityRows(advanced, state, settings, actions)
}

@Composable
private fun SecurityRows(options: List<SettingOption>, state: RecustomizeUiState, settings: ProfileSettings, actions: BlockingActions) {
    WeqayaCard(padding = 0.dp) {
        options.forEach { o ->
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

/** Ads and tracking: comfort, not protection, so nothing here is locked or waits. */
@Composable
private fun AdsPage(settings: ProfileSettings, actions: BlockingActions) {
    SectionTitle(stringResource(R.string.ads_title), desc = stringResource(R.string.ads_desc))
    WeqayaCard(padding = 0.dp) {
        PRIVACY_BLOCKLISTS.forEach { o ->
            SwitchRow(
                title = o.label,
                subtitle = o.description,
                checked = o.id in settings.blocklists,
                recommended = o.recommended,
                onChange = { actions.onBlocklist(o.id, it) },
            )
        }
        SwitchRow(
            title = stringResource(R.string.ads_disguised),
            subtitle = stringResource(R.string.ads_disguised_desc),
            checked = settings.disguisedTrackers,
            onChange = actions.onDisguised,
        )
        SwitchRow(
            title = stringResource(R.string.ads_affiliate),
            subtitle = stringResource(R.string.ads_affiliate_desc),
            checked = settings.allowAffiliate,
            onChange = actions.onAffiliate,
        )
    }
    Spacer(Modifier.height(26.dp))
    SectionTitle(stringResource(R.string.ads_makers), desc = stringResource(R.string.ads_makers_desc))
    WeqayaCard(padding = 0.dp) {
        PRIVACY_NATIVES.forEach { o ->
            SwitchRow(title = o.label, checked = o.id in settings.natives, onChange = { actions.onNative(o.id, it) })
        }
    }
}

/** What a row says when it's locked for good, or while a request to switch it off is pending. */
@Composable
private fun offNote(state: RecustomizeUiState, item: BlockItem): String? = if (item in state.locks) stringResource(R.string.lock_note) else state.waitLeft(item)?.let { left ->
    if (left > 0) stringResource(R.string.off_waiting, formatDuration(left)) else stringResource(R.string.off_ready)
}

internal fun labelOf(item: BlockItem): String = when (item.kind) {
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
        item in state.locks -> {
            SheetTitle(stringResource(R.string.lock_held_title, name), stringResource(R.string.lock_held_body))
            GradientButton(stringResource(R.string.settings_stay), actions.onKeepBlock)
            QuietButton(stringResource(R.string.settings_support), { actions.onAskToOpen(name) }, Modifier.fillMaxWidth().padding(top = 6.dp))
        }
        left == null -> {
            ConfirmContent(
                title = stringResource(if (isBlock) R.string.off_request_title_block else R.string.off_request_title, name),
                body = stringResource(R.string.off_request_body),
                confirm = stringResource(R.string.stop_request_confirm),
                cancel = stringResource(R.string.settings_stay),
                onConfirm = actions.onRequestOff,
                onCancel = actions.onKeepBlock,
                busy = state.askBusy,
            )
            // Whoever opened this and thought again can close the door behind them.
            if (item in state.lockable(item.kind)) {
                QuietButton(stringResource(R.string.lock_instead), { actions.onOpenLock(item.kind, item) }, Modifier.fillMaxWidth())
            }
        }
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
private fun SaveBar(state: RecustomizeUiState, kind: Kind?, actions: BlockingActions) {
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
                GradientButton(stringResource(R.string.recustomize_save), actions.onSave, loading = state.saving)
            } else if (state.saved) {
                Notice(stringResource(R.string.recustomize_saved), Icons.Rounded.CheckCircle, tone = NoticeTone.Good)
                // The resolve is fresh: the moment to make it last.
                if (kind != null && state.lockable(kind).isNotEmpty()) {
                    SecondaryButton(stringResource(R.string.lock_after_save), { actions.onOpenLock(kind, null) }, icon = Icons.Rounded.Lock)
                }
            }
        }
    }
}
