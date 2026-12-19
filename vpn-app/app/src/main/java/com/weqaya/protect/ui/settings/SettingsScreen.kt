package com.weqaya.protect.ui.settings

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.BugReport
import androidx.compose.material.icons.filled.Devices
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Restore
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.ProfilePickerSheet
import com.weqaya.protect.util.formatDuration
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Mint600

@Composable
fun SettingsScreen(
    onBack: () -> Unit,
    onSignedOut: () -> Unit,
    onOpenFaq: () -> Unit,
    onOpenAbout: () -> Unit,
    onOpenSetup: () -> Unit,
    viewModel: SettingsViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current

    LaunchedEffect(state.signedOut) {
        if (state.signedOut) onSignedOut()
    }

    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(bottom = 32.dp),
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onBack) {
                // AutoMirrored: in RTL the back arrow must point right, and a
                // plain ArrowBack would silently point the wrong way.
                Icon(
                    Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = stringResource(R.string.action_back),
                    tint = Ink500,
                )
            }
            Text(
                text = stringResource(R.string.settings_title),
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.primary,
            )
        }

        Spacer(Modifier.height(8.dp))

        SectionLabel(stringResource(R.string.settings_protection))
        Row(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = stringResource(R.string.settings_status),
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurface,
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier
                        .size(8.dp)
                        .background(if (state.isOn) Mint600 else Alert500, CircleShape),
                )
                Spacer(Modifier.size(8.dp))
                Text(
                    text = stringResource(
                        if (state.isOn) R.string.home_status_on else R.string.home_status_off,
                    ),
                    style = MaterialTheme.typography.titleMedium,
                    color = if (state.isOn) Mint600 else Ink500,
                )
            }
        }

        SettingsRow(
            icon = Icons.Filled.Refresh,
            title = stringResource(R.string.settings_reconnect),
            onClick = viewModel::reconnect,
        )

        SettingsRow(
            icon = Icons.Filled.Devices,
            title = stringResource(R.string.settings_setup_devices),
            onClick = onOpenSetup,
        )

        // Only for the rare account holding more than one protection. Everyone
        // else never learns this choice exists, which is the point.
        if (state.canSwitchProfile) {
            SettingsRow(
                icon = Icons.Filled.SwapHoriz,
                title = stringResource(R.string.profiles_change),
                onClick = { viewModel.showProfilePicker(true) },
            )
        }

        // The only way out of the commitment: ask, wait, then stop.
        if (state.locked) {
            val remaining = state.releaseRemainingMs
            when {
                remaining == null -> SettingsRow(
                    icon = Icons.Filled.LockOpen,
                    title = stringResource(R.string.settings_stop),
                    tint = Alert500,
                    onClick = { viewModel.showStopDialog(StopDialog.Request) },
                )
                remaining > 0 -> {
                    NoteRow(stringResource(R.string.stop_pending, formatDuration(remaining)))
                    SettingsRow(
                        icon = Icons.Filled.Close,
                        title = stringResource(R.string.stop_cancel),
                        onClick = viewModel::cancelStop,
                    )
                }
                else -> {
                    NoteRow(stringResource(R.string.stop_ready))
                    SettingsRow(
                        icon = Icons.Filled.LockOpen,
                        title = stringResource(R.string.stop_now),
                        tint = Alert500,
                        onClick = { viewModel.showStopDialog(StopDialog.Finish) },
                    )
                }
            }
            state.stopMessage?.let { NoteRow(stringResource(it), color = Alert500) }
        }

        Spacer(Modifier.height(8.dp))
        SectionLabel(stringResource(R.string.settings_help))

        // Only on a phone that has actually crashed. This is the one place a
        // non-technical user can get us a stack trace without a cable and adb.
        if (state.lastCrash != null) {
            SettingsRow(
                icon = Icons.Filled.BugReport,
                title = stringResource(R.string.settings_crash_report),
                tint = Alert500,
                onClick = { viewModel.showCrash(true) },
            )
        }

        SettingsRow(
            icon = Icons.AutoMirrored.Filled.HelpOutline,
            title = stringResource(R.string.settings_faq),
            onClick = onOpenFaq,
        )
        SettingsRow(
            icon = Icons.Filled.Lock,
            title = stringResource(R.string.settings_privacy),
            onClick = {
                // The canonical policy lives on the site — one document, one
                // place to keep accurate. An in-app copy would drift.
                runCatching {
                    context.startActivity(
                        Intent(Intent.ACTION_VIEW, Uri.parse("https://weekaya.com/privacy")),
                    )
                }
            },
        )

        Spacer(Modifier.height(8.dp))
        SectionLabel(stringResource(R.string.settings_account))

        state.account?.let { account ->
            Column(Modifier.padding(horizontal = 24.dp, vertical = 8.dp)) {
                Text(
                    text = account.name,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                Text(
                    text = account.phone,
                    style = MaterialTheme.typography.bodySmall,
                    color = Ink500,
                )
            }
        }

        if (state.locked) {
            // Committed: sign-out would drop protection, so it isn't offered.
            // Explain why, rather than leave a mysteriously missing button.
            Row(
                Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    Icons.Filled.Lock,
                    contentDescription = null,
                    tint = Mint600,
                    modifier = Modifier.size(22.dp),
                )
                Spacer(Modifier.size(16.dp))
                Text(
                    text = stringResource(R.string.settings_locked_note),
                    style = MaterialTheme.typography.bodyMedium,
                    color = Ink500,
                )
            }
        } else {
            SettingsRow(
                icon = Icons.AutoMirrored.Filled.Login,
                title = stringResource(R.string.settings_sign_out),
                tint = Alert500,
                onClick = viewModel::askSignOut,
            )
        }

        // Always reachable, locked or not (Google Play requires it). It runs on
        // the same waiting period as stopping, so it's never a faster way out.
        val deletion = state.deletion
        if (deletion == null) {
            SettingsRow(
                icon = Icons.Filled.DeleteForever,
                title = stringResource(R.string.delete_account),
                tint = Alert500,
                onClick = { viewModel.showDeleteConfirm(true) },
            )
        } else {
            NoteRow(
                stringResource(
                    R.string.delete_pending,
                    formatDuration((deletion.dueAt - System.currentTimeMillis()).coerceAtLeast(0)),
                ),
                color = Alert500,
            )
            SettingsRow(
                icon = Icons.Filled.Restore,
                title = stringResource(R.string.delete_cancel),
                onClick = { if (!state.deleteBusy) viewModel.cancelDeletion() },
            )
        }
        state.deleteMessage?.let { NoteRow(stringResource(it), color = Alert500) }

        Spacer(Modifier.height(24.dp))

        Text(
            text = stringResource(R.string.settings_version, BuildConfig.VERSION_NAME),
            style = MaterialTheme.typography.bodySmall,
            color = Ink500,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp),
        )
    }

    val crash = state.lastCrash
    if (state.showCrash && crash != null) {
        CrashDialog(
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
            onDismiss = { viewModel.showCrash(false) },
            onClear = viewModel::clearCrash,
        )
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
        AlertDialog(
            onDismissRequest = { viewModel.showStopDialog(null) },
            title = {
                Text(stringResource(if (dialog == StopDialog.Request) R.string.stop_request_title else R.string.stop_now))
            },
            text = {
                Text(
                    stringResource(
                        if (dialog == StopDialog.Request) R.string.stop_request_body else R.string.stop_now_body,
                    ),
                )
            },
            confirmButton = {
                TextButton(
                    enabled = !state.stopBusy,
                    onClick = {
                        if (dialog == StopDialog.Request) viewModel.requestStop()
                        else viewModel.finishStop(context)
                    },
                ) {
                    Text(
                        stringResource(if (dialog == StopDialog.Request) R.string.stop_request_confirm else R.string.stop_now),
                        color = Alert500,
                    )
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.showStopDialog(null) }) {
                    Text(stringResource(R.string.settings_cancel))
                }
            },
            containerColor = MaterialTheme.colorScheme.surface,
        )
    }

    if (state.showDeleteConfirm) {
        AlertDialog(
            onDismissRequest = { viewModel.showDeleteConfirm(false) },
            title = { Text(stringResource(R.string.delete_confirm_title)) },
            text = { Text(stringResource(R.string.delete_confirm_body)) },
            confirmButton = {
                TextButton(enabled = !state.deleteBusy, onClick = viewModel::requestDeletion) {
                    Text(stringResource(R.string.delete_confirm_action), color = Alert500)
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.showDeleteConfirm(false) }) {
                    Text(stringResource(R.string.settings_cancel))
                }
            },
            containerColor = MaterialTheme.colorScheme.surface,
        )
    }

    if (state.showSignOutConfirm) {
        AlertDialog(
            onDismissRequest = viewModel::dismissSignOut,
            title = { Text(stringResource(R.string.settings_sign_out_confirm_title)) },
            // Signing out silently drops protection. Saying so up front is the
            // difference between a choice and a nasty surprise.
            text = { Text(stringResource(R.string.settings_sign_out_confirm_body)) },
            confirmButton = {
                TextButton(onClick = { viewModel.signOut(context) }) {
                    Text(
                        stringResource(R.string.settings_sign_out_confirm),
                        color = Alert500,
                    )
                }
            },
            dismissButton = {
                TextButton(onClick = viewModel::dismissSignOut) {
                    Text(stringResource(R.string.settings_cancel))
                }
            },
            containerColor = MaterialTheme.colorScheme.surface,
        )
    }
}

/**
 * The recorded stack trace, verbatim and scrollable.
 *
 * Shown in Latin/LTR: it's code, and mirroring it would make the frames
 * unreadable in the one situation where every character matters.
 */
@Composable
private fun CrashDialog(
    trace: String,
    onShare: () -> Unit,
    onDismiss: () -> Unit,
    onClear: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(stringResource(R.string.settings_crash_report)) },
        text = {
            Column {
                Text(
                    stringResource(R.string.settings_crash_body),
                    style = MaterialTheme.typography.bodyMedium,
                    color = Ink500,
                )
                Spacer(Modifier.height(12.dp))
                Box(
                    Modifier
                        .heightIn(max = 260.dp)
                        .verticalScroll(rememberScrollState()),
                ) {
                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                        Text(
                            text = trace,
                            style = MaterialTheme.typography.bodySmall,
                            fontFamily = FontFamily.Monospace,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onShare) {
                Text(
                    stringResource(R.string.settings_crash_share),
                    color = MaterialTheme.colorScheme.primary,
                )
            }
        },
        dismissButton = {
            TextButton(onClick = onClear) {
                Text(stringResource(R.string.settings_crash_clear), color = Ink500)
            }
        },
        containerColor = MaterialTheme.colorScheme.surface,
    )
}

@Composable
private fun NoteRow(text: String, color: Color = Ink500) {
    Text(
        text = text,
        style = MaterialTheme.typography.bodyMedium,
        color = color,
        modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 10.dp),
    )
}

@Composable
private fun SectionLabel(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.labelMedium,
        color = Ink500,
        modifier = Modifier
            .fillMaxWidth()
            .background(Ink100)
            .padding(horizontal = 24.dp, vertical = 8.dp),
    )
}

@Composable
private fun SettingsRow(
    icon: ImageVector,
    title: String,
    tint: Color = Ink500,
    onClick: () -> Unit,
) {
    Column {
        Row(
            Modifier
                .fillMaxWidth()
                .clickable(onClick = onClick)
                .padding(horizontal = 24.dp, vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(22.dp))
            Spacer(Modifier.size(16.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.bodyLarge,
                color = if (tint == Alert500) Alert500 else MaterialTheme.colorScheme.onSurface,
            )
        }
        HorizontalDivider(
            color = MaterialTheme.colorScheme.outlineVariant,
            modifier = Modifier.padding(horizontal = 24.dp),
        )
    }
}
