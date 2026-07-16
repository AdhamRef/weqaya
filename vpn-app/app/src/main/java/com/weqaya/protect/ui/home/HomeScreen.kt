package com.weqaya.protect.ui.home

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.ui.components.DetailRow
import com.weqaya.protect.ui.components.TrustCard
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.theme.Alert50
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Mint100
import com.weqaya.protect.ui.theme.Mint600
import com.weqaya.protect.util.formatDuration
import com.weqaya.protect.util.formatLastSync
import com.weqaya.protect.util.rememberOnResume

@Composable
fun HomeScreen(
    onOpenSettings: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current

    // The user can change Private DNS or the battery exemption in system
    // settings and come straight back; re-check rather than trust what we
    // learned when the screen was first composed.
    rememberOnResume { viewModel.onResume() }

    // Android's VPN consent dialog. Only an Activity can show it, and until it
    // returns OK the service cannot legally start — the FGS type we declare is
    // gated on the same grant.
    val consentLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            viewModel.enableProtection(context)
        }
        // Denied: say nothing. They saw a frightening dialog and declined, which
        // is a reasonable thing to do; nagging is how we'd lose them. The shield
        // stays grey, and the button is still there when they're ready.
    }

    val notificationLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { /* Either way, protection is unaffected — this only gates alerts. */ }

    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationLauncher.launch(android.Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .padding(top = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = state.account?.name.orEmpty(),
                style = MaterialTheme.typography.titleMedium,
                color = Ink500,
            )
            IconButton(onClick = onOpenSettings) {
                Icon(
                    Icons.Filled.Settings,
                    contentDescription = stringResource(R.string.settings_title),
                    tint = Ink500,
                )
            }
        }

        Spacer(Modifier.height(8.dp))

        ShieldIndicator(state = state.protection)

        Spacer(Modifier.height(16.dp))

        Text(
            text = when (state.protection) {
                is ProtectionState.On -> stringResource(R.string.home_status_on)
                is ProtectionState.Connecting -> stringResource(R.string.home_status_connecting)
                is ProtectionState.Failed -> stringResource(R.string.home_status_failed)
                else -> stringResource(R.string.home_status_off)
            },
            style = MaterialTheme.typography.headlineSmall,
            color = if (state.isOn) Mint600 else MaterialTheme.colorScheme.primary,
        )

        Spacer(Modifier.height(6.dp))

        Text(
            text = stringResource(
                if (state.isOn) R.string.home_hint_on else R.string.home_hint_off,
            ),
            style = MaterialTheme.typography.bodyMedium,
            color = Ink500,
            textAlign = TextAlign.Center,
        )

        Spacer(Modifier.height(24.dp))

        if (state.hasProfile) {
            ProtectionButton(
                isOn = state.isOn,
                connecting = state.protection is ProtectionState.Connecting,
                onEnable = {
                    // prepare() returns an Intent the first time and null once
                    // consent is held — so this is both the check and the ask.
                    val intent = viewModel.let { _ ->
                        android.net.VpnService.prepare(context)
                    }
                    if (intent != null) consentLauncher.launch(intent)
                    else viewModel.enableProtection(context)
                },
                onDisable = { viewModel.disableProtection(context) },
            )
        } else {
            NoProfileCard(onRefresh = viewModel::refresh)
        }

        Spacer(Modifier.height(20.dp))

        // Warnings before details: if Private DNS is fighting us, nothing below
        // is worth reading yet.
        when (val conflict = state.dnsConflict) {
            is DnsConflict.Conflicting -> DnsConflictCard(conflict.hostname, context)
            is DnsConflict.AlreadyProtected -> AlreadyProtectedCard()
            DnsConflict.None -> Unit
        }

        if (!state.batteryUnrestricted && state.isOn) {
            BatteryWarningCard(context)
            Spacer(Modifier.height(16.dp))
        }

        if (state.hasProfile) {
            DashboardCard(state = state, onChangeProfile = { viewModel.showProfilePicker(true) })
            Spacer(Modifier.height(16.dp))
        }

        TrustCard()
    }

    if (state.showProfilePicker) {
        ProfilePickerSheet(
            profiles = state.profiles,
            selected = state.selected,
            onSelect = viewModel::selectProfile,
            onDismiss = { viewModel.showProfilePicker(false) },
        )
    }
}

/**
 * The single action the app exists for.
 *
 * Enabling is a filled, unmissable button. Disabling is a quiet outline — it
 * should never be the thing a thumb finds by accident, because the cost of an
 * accidental tap is asymmetric: turning protection off by mistake is a silent
 * failure, turning it on by mistake is harmless.
 */
@Composable
private fun ProtectionButton(
    isOn: Boolean,
    connecting: Boolean,
    onEnable: () -> Unit,
    onDisable: () -> Unit,
) {
    if (isOn) {
        OutlinedButton(
            onClick = onDisable,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(56.dp),
        ) {
            Text(stringResource(R.string.home_disable), style = MaterialTheme.typography.labelLarge)
        }
    } else {
        Button(
            onClick = onEnable,
            enabled = !connecting,
            shape = RoundedCornerShape(18.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = Color.White,
            ),
            modifier = Modifier
                .fillMaxWidth()
                .height(56.dp),
        ) {
            Text(stringResource(R.string.home_enable), style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
private fun DashboardCard(state: HomeUiState, onChangeProfile: () -> Unit) {
    WeqayaCard {
        Text(
            text = stringResource(R.string.dash_title),
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(Modifier.height(4.dp))

        DetailRow(
            label = stringResource(R.string.dash_status),
            value = stringResource(
                if (state.isOn) R.string.home_status_on else R.string.home_status_off,
            ),
            valueColor = if (state.isOn) Mint600 else Ink500,
        )
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

        (state.protection as? ProtectionState.On)?.let { on ->
            DetailRow(
                label = stringResource(R.string.dash_connected_since),
                value = formatDuration(System.currentTimeMillis() - on.since),
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
        }

        DetailRow(
            label = stringResource(R.string.dash_last_sync),
            value = formatLastSync(state.lastSyncAt),
        )
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

        DetailRow(
            label = stringResource(R.string.dash_profile),
            value = state.selected?.displayName.orEmpty(),
        )
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

        DetailRow(
            label = stringResource(R.string.dash_hostname),
            value = state.selected?.dnsHostname.orEmpty(),
        )

        if (state.profiles.size > 1) {
            Spacer(Modifier.height(8.dp))
            TextButton(onClick = onChangeProfile, modifier = Modifier.fillMaxWidth()) {
                Text(stringResource(R.string.profiles_change))
            }
        }
    }
}

@Composable
private fun NoProfileCard(onRefresh: () -> Unit) {
    WeqayaCard {
        Text(
            text = stringResource(R.string.profiles_empty_title),
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = stringResource(R.string.profiles_empty_body),
            style = MaterialTheme.typography.bodyMedium,
            color = Ink500,
        )
        Spacer(Modifier.height(16.dp))
        OutlinedButton(onClick = onRefresh, modifier = Modifier.fillMaxWidth()) {
            Text(stringResource(R.string.profiles_refresh))
        }
    }
}

/**
 * Private DNS strict mode is set to someone else's resolver.
 *
 * This is the one state where the app genuinely cannot work: the platform
 * ignores our resolver and, because we route only a /32, its own servers are
 * unreachable — so DNS fails device-wide. The user must be told plainly, or
 * they'll conclude وقاية broke their phone.
 */
@Composable
private fun DnsConflictCard(hostname: String, context: android.content.Context) {
    Box(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(Alert50)
            .padding(20.dp),
    ) {
        Column {
            Text(
                text = stringResource(R.string.dns_conflict_title),
                style = MaterialTheme.typography.titleMedium,
                color = Alert500,
            )
            Spacer(Modifier.height(8.dp))
            Text(
                text = stringResource(R.string.dns_conflict_body, hostname),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface,
            )
            Spacer(Modifier.height(16.dp))
            OutlinedButton(
                onClick = {
                    runCatching {
                        // Deep-links to the Private DNS screen where available;
                        // Wireless settings is the closest reliable fallback.
                        context.startActivity(
                            Intent(Settings.ACTION_WIRELESS_SETTINGS)
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                        )
                    }
                },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(stringResource(R.string.dns_conflict_action))
            }
        }
    }
    Spacer(Modifier.height(16.dp))
}

/**
 * Private DNS is already pointed at this profile.
 *
 * The honest message: the phone is doing our job natively and better, and the
 * app is redundant here. Saying so costs us a "user" and buys the trust that
 * makes someone recommend وقاية to their family.
 */
@Composable
private fun AlreadyProtectedCard() {
    Box(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(Mint100)
            .padding(20.dp),
    ) {
        Column {
            Text(
                text = stringResource(R.string.dns_native_title),
                style = MaterialTheme.typography.titleMedium,
                color = Mint600,
            )
            Spacer(Modifier.height(8.dp))
            Text(
                text = stringResource(R.string.dns_native_body),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface,
            )
        }
    }
    Spacer(Modifier.height(16.dp))
}

@Composable
private fun BatteryWarningCard(context: android.content.Context) {
    WeqayaCard {
        Text(
            text = stringResource(R.string.battery_title),
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = stringResource(R.string.battery_body),
            style = MaterialTheme.typography.bodyMedium,
            color = Ink500,
        )
        Spacer(Modifier.height(16.dp))
        OutlinedButton(
            onClick = {
                runCatching {
                    context.startActivity(
                        @Suppress("BatteryLife")
                        Intent(
                            Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                            Uri.parse("package:${context.packageName}"),
                        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                    )
                }.onFailure {
                    // Some OEM ROMs ship without this Activity. Fall back to the
                    // app's own settings page rather than crashing on a phone
                    // that is, ironically, the exact kind this app is for.
                    runCatching {
                        context.startActivity(
                            Intent(
                                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                                Uri.parse("package:${context.packageName}"),
                            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                        )
                    }
                }
            },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(stringResource(R.string.battery_action))
        }
    }
}
