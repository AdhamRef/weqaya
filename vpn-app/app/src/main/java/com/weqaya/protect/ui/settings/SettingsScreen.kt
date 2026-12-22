package com.weqaya.protect.ui.settings

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.BugReport
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.HourglassTop
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material.icons.rounded.PauseCircle
import androidx.compose.material.icons.rounded.Policy
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.ui.components.AppSheet
import com.weqaya.protect.ui.components.ConfirmContent
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.ListRow
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.components.ProfilePickerSheet
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.ScreenHeader
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.components.StatusPill
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.login.HELP_URL
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Gold200
import com.weqaya.protect.ui.theme.Gold400
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.util.formatDuration

data class SettingsActions(
    val onReconnect: () -> Unit = {},
    val onSwitchProfile: () -> Unit = {},
    val onStop: (StopDialog) -> Unit = {},
    val onCancelStop: () -> Unit = {},
    val onCrash: () -> Unit = {},
    val onFaq: () -> Unit = {},
    val onSupport: () -> Unit = {},
    val onPrivacy: () -> Unit = {},
    val onAbout: () -> Unit = {},
    val onSignOut: () -> Unit = {},
    val onDelete: () -> Unit = {},
    val onCancelDelete: () -> Unit = {},
)

@Composable
fun SettingsScreen(
    onSignedOut: () -> Unit,
    onOpenFaq: () -> Unit,
    onOpenAbout: () -> Unit,
    viewModel: SettingsViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current

    LaunchedEffect(state.signedOut) {
        if (state.signedOut) onSignedOut()
    }

    SettingsContent(
        state,
        SettingsActions(
            onReconnect = viewModel::reconnect,
            onSwitchProfile = { viewModel.showProfilePicker(true) },
            onStop = viewModel::showStopDialog,
            onCancelStop = viewModel::cancelStop,
            onCrash = { viewModel.showCrash(true) },
            onFaq = onOpenFaq,
            onSupport = { context.open(HELP_URL) },
            // The canonical policy lives on the site — one document, one place to
            // keep accurate. An in-app copy would drift.
            onPrivacy = { context.open("https://weekaya.com/privacy") },
            onAbout = onOpenAbout,
            onSignOut = viewModel::askSignOut,
            onDelete = { viewModel.showDeleteConfirm(true) },
            onCancelDelete = { if (!state.deleteBusy) viewModel.cancelDeletion() },
        ),
    )

    val crash = state.lastCrash
    if (state.showCrash && crash != null) {
        AppSheet(onDismiss = { viewModel.showCrash(false) }) {
            CrashContent(
                trace = crash,
                onShare = {
                    // ACTION_SEND rather than a silent upload: the app's promise is
                    // that it sends nothing on its own, and a crash report is no
                    // exception. The user picks the app and sees the text first.
                    runCatching {
                        context.startActivity(
                            Intent.createChooser(
                                Intent(Intent.ACTION_SEND)
                                    .setType("text/plain")
                                    .putExtra(Intent.EXTRA_SUBJECT, "Weekaya crash")
                                    .putExtra(Intent.EXTRA_TEXT, crash),
                                null,
                            ),
                        )
                    }
                },
                onClear = viewModel::clearCrash,
            )
        }
    }

    if (state.showProfilePicker) {
        ProfilePickerSheet(
            profiles = state.profiles,
            selected = state.selectedProfile,
            onSelect = viewModel::selectProfile,
            onDismiss = { viewModel.showProfilePicker(false) },
        )
    }

    state.stopDialog?.let { dialog ->
        val request = dialog == StopDialog.Request
        AppSheet(onDismiss = { viewModel.showStopDialog(null) }) {
            ConfirmContent(
                title = stringResource(if (request) R.string.stop_request_title else R.string.stop_now),
                body = stringResource(if (request) R.string.stop_request_body else R.string.stop_now_body),
                confirm = stringResource(if (request) R.string.stop_request_confirm else R.string.stop_now),
                cancel = stringResource(R.string.settings_stay),
                onConfirm = { if (request) viewModel.requestStop() else viewModel.finishStop(context) },
                onCancel = { viewModel.showStopDialog(null) },
                danger = true,
                busy = state.stopBusy,
            )
        }
    }

    if (state.showDeleteConfirm) {
        AppSheet(onDismiss = { viewModel.showDeleteConfirm(false) }) {
            ConfirmContent(
                title = stringResource(R.string.delete_confirm_title),
                body = stringResource(R.string.delete_confirm_body),
                confirm = stringResource(R.string.delete_confirm_action),
                cancel = stringResource(R.string.delete_keep),
                onConfirm = viewModel::requestDeletion,
                onCancel = { viewModel.showDeleteConfirm(false) },
                danger = true,
                busy = state.deleteBusy,
            )
        }
    }

    if (state.showSignOutConfirm) {
        AppSheet(onDismiss = viewModel::dismissSignOut) {
            // Signing out silently drops protection. Saying so up front is the
            // difference between a choice and a nasty surprise.
            ConfirmContent(
                title = stringResource(R.string.settings_sign_out_confirm_title),
                body = stringResource(R.string.settings_sign_out_confirm_body),
                confirm = stringResource(R.string.settings_sign_out_confirm),
                cancel = stringResource(R.string.settings_cancel),
                onConfirm = { viewModel.signOut(context) },
                onCancel = viewModel::dismissSignOut,
                danger = true,
            )
        }
    }
}

private fun Context.open(url: String) {
    runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
}

@Composable
fun SettingsContent(state: SettingsUiState, actions: SettingsActions) {
    Column(Modifier.fillMaxSize().background(Canvas)) {
        ScreenHeader(stringResource(R.string.settings_title))
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = Gutter)
                .padding(top = 6.dp, bottom = 28.dp),
        ) {
            AccountCard(state)

            Section(R.string.settings_protection)
            StopNotices(state, actions)
            WeqayaCard(padding = 0.dp) {
                ListRow(
                    Icons.Rounded.Refresh,
                    stringResource(R.string.settings_reconnect),
                    actions.onReconnect,
                    subtitle = stringResource(R.string.settings_reconnect_sub),
                )
                // Only for the rare account holding more than one protection.
                // Everyone else never learns this choice exists.
                if (state.canSwitchProfile) {
                    ListRow(Icons.Rounded.SwapHoriz, stringResource(R.string.profiles_change), actions.onSwitchProfile)
                }
                // The only way out of the commitment: ask, wait, then stop.
                if (state.locked && state.releaseRemainingMs == null) {
                    ListRow(
                        Icons.Rounded.PauseCircle,
                        stringResource(R.string.settings_stop),
                        { actions.onStop(StopDialog.Request) },
                        subtitle = stringResource(R.string.settings_stop_sub),
                    )
                }
            }
            state.stopMessage?.let { ErrorNote(it) }

            Section(R.string.settings_help)
            WeqayaCard(padding = 0.dp) {
                // Only on a phone that has actually crashed. This is the one place a
                // non-technical user can get us a stack trace without a cable.
                if (state.lastCrash != null) {
                    ListRow(Icons.Rounded.BugReport, stringResource(R.string.settings_crash_report), actions.onCrash, danger = true)
                }
                ListRow(Icons.AutoMirrored.Rounded.HelpOutline, stringResource(R.string.settings_faq), actions.onFaq)
                ListRow(Icons.AutoMirrored.Rounded.Chat, stringResource(R.string.settings_support), actions.onSupport)
                ListRow(Icons.Rounded.Policy, stringResource(R.string.settings_privacy), actions.onPrivacy)
                ListRow(Icons.Rounded.Info, stringResource(R.string.settings_about), actions.onAbout)
            }

            Section(R.string.settings_account)
            // Always reachable, locked or not (Google Play requires it). It runs on
            // the same waiting period as stopping, so it's never a faster way out.
            state.deletion?.let { deletion ->
                Notice(
                    title = stringResource(R.string.delete_pending_title),
                    text = stringResource(
                        R.string.delete_pending,
                        formatDuration(deletion.dueAt - System.currentTimeMillis()),
                    ),
                    icon = Icons.Rounded.HourglassTop,
                    tone = NoticeTone.Bad,
                ) { SecondaryButton(stringResource(R.string.delete_cancel), actions.onCancelDelete, enabled = !state.deleteBusy) }
                Spacer(Modifier.height(12.dp))
            }
            if (state.locked) {
                // Committed: sign-out would drop protection, so it isn't offered.
                // Explain why, rather than leave a mysteriously missing button.
                Notice(
                    stringResource(
                        if (state.releaseRemainingMs == null) R.string.settings_locked_note
                        else R.string.settings_locked_note_pending,
                    ),
                    Icons.Rounded.Lock,
                )
                Spacer(Modifier.height(12.dp))
            }
            if (!state.locked || state.deletion == null) {
                WeqayaCard(padding = 0.dp) {
                    if (!state.locked) {
                        ListRow(Icons.AutoMirrored.Rounded.Logout, stringResource(R.string.settings_sign_out), actions.onSignOut)
                    }
                    if (state.deletion == null) {
                        ListRow(Icons.Rounded.DeleteOutline, stringResource(R.string.delete_account), actions.onDelete, danger = true)
                    }
                }
            }
            state.deleteMessage?.let { ErrorNote(it) }

            Spacer(Modifier.height(24.dp))
            Text(
                stringResource(R.string.settings_version, BuildConfig.VERSION_NAME),
                style = MaterialTheme.typography.bodySmall,
                color = Ink600,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun Section(title: Int) {
    Spacer(Modifier.height(26.dp))
    SectionTitle(stringResource(title))
}

@Composable
private fun ErrorNote(res: Int) {
    Spacer(Modifier.height(12.dp))
    Notice(stringResource(res), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
}

/** Who's signed in, and whether this phone is protected. */
@Composable
private fun AccountCard(state: SettingsUiState) {
    WeqayaCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Mascot(if (state.isOn) Mood.Wink else Mood.Sleep, Modifier.height(60.dp))
            Spacer(Modifier.width(16.dp))
            Column(Modifier.weight(1f)) {
                state.account?.let { account ->
                    Text(account.name, style = MaterialTheme.typography.titleLarge, color = Brand800)
                    // A phone number reads left to right, "+" first, even here.
                    Text(
                        "\u2066${account.phone}\u2069",
                        style = MaterialTheme.typography.bodyMedium,
                        color = Ink600,
                    )
                    Spacer(Modifier.height(8.dp))
                }
                if (state.isOn) {
                    StatusPill(stringResource(R.string.home_status_on), Icons.Rounded.CheckCircle)
                } else {
                    StatusPill(stringResource(R.string.home_status_off), Icons.Rounded.PauseCircle, fg = Ink700, bg = Ink100)
                }
            }
        }
    }
}

/** A pending stop: how much of the wait has passed, and the way to call it off. */
@Composable
private fun StopNotices(state: SettingsUiState, actions: SettingsActions) {
    val remaining = state.releaseRemainingMs
    if (!state.locked || remaining == null) return
    if (remaining > 0) {
        Notice(
            title = stringResource(R.string.stop_pending_title),
            text = stringResource(R.string.stop_pending, formatDuration(remaining)),
            icon = Icons.Rounded.HourglassTop,
            tone = NoticeTone.Next,
        ) {
            LinearProgressIndicator(
                progress = { 1f - remaining.toFloat() / Guard.COOLDOWN_MS },
                modifier = Modifier.fillMaxWidth().height(8.dp).clip(PillShape),
                color = Gold400,
                trackColor = Gold200.copy(alpha = 0.5f),
                gapSize = 0.dp,
                drawStopIndicator = {},
            )
            Spacer(Modifier.height(14.dp))
            SecondaryButton(stringResource(R.string.stop_cancel), actions.onCancelStop)
        }
    } else {
        Notice(
            title = stringResource(R.string.stop_ready_title),
            text = stringResource(R.string.stop_ready),
            icon = Icons.Rounded.LockOpen,
            tone = NoticeTone.Next,
        ) {
            SecondaryButton(stringResource(R.string.settings_stay), actions.onCancelStop)
            QuietButton(stringResource(R.string.stop_now), { actions.onStop(StopDialog.Finish) }, Modifier.fillMaxWidth())
        }
    }
    Spacer(Modifier.height(12.dp))
}

/**
 * The recorded stack trace, verbatim and scrollable.
 *
 * Shown in Latin/LTR: it's code, and mirroring it would make the frames
 * unreadable in the one situation where every character matters.
 */
@Composable
private fun CrashContent(trace: String, onShare: () -> Unit, onClear: () -> Unit) {
    SheetTitle(stringResource(R.string.settings_crash_report), stringResource(R.string.settings_crash_body))
    Box(
        Modifier
            .fillMaxWidth()
            .heightIn(max = 240.dp)
            .clip(MaterialTheme.shapes.medium)
            .background(Ink100)
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
    ) {
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
            Text(trace, style = MaterialTheme.typography.bodySmall, fontFamily = FontFamily.Monospace, color = Ink700)
        }
    }
    Spacer(Modifier.height(20.dp))
    GradientButton(stringResource(R.string.settings_crash_share), onShare)
    QuietButton(stringResource(R.string.settings_crash_clear), onClear, Modifier.fillMaxWidth())
}
