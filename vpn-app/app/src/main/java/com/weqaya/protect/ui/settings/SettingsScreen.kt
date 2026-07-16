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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.TrustCard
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
                text = stringResource(R.string.dash_status),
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

        Spacer(Modifier.height(8.dp))
        SectionLabel(stringResource(R.string.settings_help))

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
        SettingsRow(
            icon = Icons.Filled.Info,
            title = stringResource(R.string.settings_about),
            onClick = onOpenAbout,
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

        SettingsRow(
            icon = Icons.AutoMirrored.Filled.Login,
            title = stringResource(R.string.settings_sign_out),
            tint = Alert500,
            onClick = viewModel::askSignOut,
        )

        Spacer(Modifier.height(24.dp))

        Box(Modifier.padding(horizontal = 20.dp)) { TrustCard() }

        Spacer(Modifier.height(16.dp))

        Text(
            text = stringResource(R.string.settings_version, BuildConfig.VERSION_NAME),
            style = MaterialTheme.typography.bodySmall,
            color = Ink500,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp),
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
