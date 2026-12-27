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
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PauseCircle
import androidx.compose.material.icons.rounded.Policy
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.SwapHoriz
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
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.ui.components.AppSheet
import com.weqaya.protect.ui.components.ConfirmContent
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.ListRow
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.ProfilePickerSheet
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.ScreenHeader
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.components.StatusPill
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.util.rememberOnResume
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700

data class SettingsActions(
    val onEditAccount: () -> Unit = {},
    val onReconnect: () -> Unit = {},
    val onSwitchProfile: () -> Unit = {},
    val onAsk: (RequestType) -> Unit = {},
    val onCancelRequest: (ReviewKind) -> Unit = {},
    val onDismiss: (ReviewRequest) -> Unit = {},
    val onCrash: () -> Unit = {},
    val onFaq: () -> Unit = {},
    val onSupport: () -> Unit = {},
    val onPrivacy: () -> Unit = {},
    val onAbout: () -> Unit = {},
    val onSignOut: () -> Unit = {},
)

@Composable
fun SettingsScreen(
    onSignedOut: () -> Unit,
    onOpenFaq: () -> Unit,
    onOpenAbout: () -> Unit,
    onOpenContact: () -> Unit,
    viewModel: SettingsViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current

    rememberOnResume { viewModel.onResume() }

    LaunchedEffect(state.signedOut) {
        if (state.signedOut) onSignedOut()
    }

    SettingsContent(
        state,
        SettingsActions(
            onEditAccount = { viewModel.edit(true) },
            onReconnect = viewModel::reconnect,
            onSwitchProfile = { viewModel.showProfilePicker(true) },
            onAsk = viewModel::ask,
            onCancelRequest = viewModel::cancelRequest,
            onDismiss = viewModel::dismiss,
            onCrash = { viewModel.showCrash(true) },
            onFaq = onOpenFaq,
            onSupport = onOpenContact,
            // The canonical policy lives on the site — one document, one place to
            // keep accurate. An in-app copy would drift.
            onPrivacy = { context.open("https://weekaya.com/privacy") },
            onAbout = onOpenAbout,
            onSignOut = viewModel::askSignOut,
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

    state.account?.takeIf { state.editing }?.let { account ->
        AppSheet(onDismiss = { viewModel.edit(false) }) {
            EditAccountForm(
                account = account,
                busy = state.editBusy,
                error = state.editError,
                onSave = viewModel::saveAccount,
                onForgot = {
                    viewModel.edit(false)
                    onOpenContact()
                },
                onCancel = { viewModel.edit(false) },
            )
        }
    }

    state.asking?.let { type ->
        AppSheet(onDismiss = { viewModel.ask(null) }) {
            RequestForm(
                type = type,
                busy = state.requestBusy,
                error = state.requestError,
                onSend = viewModel::send,
                onCancel = { viewModel.ask(null) },
                knownPhone = state.contactPhone,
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
            AccountCard(state, actions.onEditAccount)

            Section(R.string.settings_protection)
            state.stopRequest?.let { request ->
                RequestNotice(
                    request,
                    state.nativeDns,
                    onDismiss = { actions.onDismiss(request) },
                    onCancel = { actions.onCancelRequest(ReviewKind.Stop) },
                    busy = state.requestBusy,
                )
                Spacer(Modifier.height(12.dp))
            }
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
                // The only way out of the commitment: say why, and we answer.
                if (state.locked && !state.stopPending) {
                    ListRow(
                        Icons.Rounded.PauseCircle,
                        stringResource(R.string.settings_stop),
                        { actions.onAsk(RequestType.Stop) },
                        subtitle = stringResource(R.string.settings_stop_sub),
                    )
                }
                if (!state.locked && state.adminActive && !state.stopPending) {
                    ListRow(
                        Icons.Rounded.DeleteOutline,
                        stringResource(R.string.settings_uninstall),
                        { actions.onAsk(RequestType.Uninstall) },
                        subtitle = stringResource(R.string.settings_uninstall_sub),
                    )
                }
            }
            // While the form is open it shows its own.
            if (state.asking == null) state.requestError?.let { ErrorNote(it) }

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
            // Always reachable, locked or not (Google Play requires it).
            state.deleteRequest?.let { request ->
                RequestNotice(
                    request,
                    state.nativeDns,
                    onDismiss = { actions.onDismiss(request) },
                    onCancel = { actions.onCancelRequest(ReviewKind.Delete) },
                    busy = state.requestBusy,
                )
                Spacer(Modifier.height(12.dp))
            }
            if (state.locked) {
                // Committed: sign-out would drop protection, so it isn't offered.
                // Explain why, rather than leave a mysteriously missing button.
                Notice(
                    stringResource(if (state.stopPending) R.string.settings_locked_note_pending else R.string.settings_locked_note),
                    Icons.Rounded.Lock,
                )
                Spacer(Modifier.height(12.dp))
            }
            if (!state.locked || !state.deletePending) {
                WeqayaCard(padding = 0.dp) {
                    if (!state.locked) {
                        ListRow(Icons.AutoMirrored.Rounded.Logout, stringResource(R.string.settings_sign_out), actions.onSignOut)
                    }
                    if (!state.deletePending) {
                        ListRow(Icons.Rounded.DeleteOutline, stringResource(R.string.delete_account), { actions.onAsk(RequestType.Delete) }, danger = true)
                    }
                }
            }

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
private fun AccountCard(state: SettingsUiState, onEdit: () -> Unit) {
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
        if (state.account != null) {
            Spacer(Modifier.height(14.dp))
            if (state.edited) {
                Notice(stringResource(R.string.account_saved), Icons.Rounded.CheckCircle, tone = NoticeTone.Good)
                Spacer(Modifier.height(10.dp))
            }
            SecondaryButton(stringResource(R.string.account_edit), onEdit)
        }
    }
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
