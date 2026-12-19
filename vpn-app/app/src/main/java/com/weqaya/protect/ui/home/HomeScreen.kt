package com.weqaya.protect.ui.home

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Insights
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.ui.components.BrandGradient
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.components.auroraBackground
import com.weqaya.protect.ui.theme.Alert50
import com.weqaya.protect.ui.theme.Alert500
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.ui.theme.Ink50
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Mint400
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint600
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.util.formatDuration
import com.weqaya.protect.util.rememberOnResume
import kotlinx.coroutines.delay

/** The web dashboard: blocked counts and activity for every protection. */
private const val REPORTS_URL = "https://weekaya.com/dashboard"

/**
 * Home: am I protected, and how hard is it to switch off?
 *
 * One hero with the state and the single action, then a "strength" checklist of
 * every layer that keeps protection on — each with one tap to fix — then two
 * shortcuts. Nothing to read that doesn't ask for something.
 */
@Composable
fun HomeScreen(
    onOpenSettings: () -> Unit,
    onOpenFaq: () -> Unit,
    onRecustomize: (String) -> Unit,
    onOpenSetup: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val autoEnable by viewModel.guard.autoEnableRequest.collectAsStateWithLifecycle()
    val context = LocalContext.current

    rememberOnResume { viewModel.onResume() }

    val consentLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        // Trust the permission itself, not the result code: several ROMs report
        // RESULT_CANCELED even after the user tapped OK, and the tap then
        // looked like it did nothing at all.
        if (result.resultCode == Activity.RESULT_OK || viewModel.hasVpnConsent()) {
            viewModel.enableProtection(context)
        } else {
            Toast.makeText(context, R.string.consent_denied, Toast.LENGTH_LONG).show()
        }
    }

    val notificationLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { }

    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationLauncher.launch(android.Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    val onEnable: () -> Unit = {
        // prepare() returns an Intent the first time and null once consent is held.
        val prepared = runCatching { android.net.VpnService.prepare(context) }
        val intent = prepared.getOrNull()
        when {
            // A ROM whose VPN system is broken: say so instead of doing nothing.
            prepared.isFailure -> Toast.makeText(context, R.string.enable_failed, Toast.LENGTH_LONG).show()
            intent != null -> {
                // Our own consent prompt; the guard covers anyone else's.
                viewModel.guard.allowSetupScreens(com.weqaya.protect.guard.Guard.SetupScreen.VpnConsent)
                runCatching { consentLauncher.launch(intent) }
                    .onFailure { Toast.makeText(context, R.string.enable_failed, Toast.LENGTH_LONG).show() }
            }
            !viewModel.enableProtection(context) ->
                Toast.makeText(context, R.string.enable_failed, Toast.LENGTH_LONG).show()
        }
    }

    // Committed and down — killed, revoked, or another VPN took over: bring it
    // straight back rather than waiting for a tap.
    // Capped, so a phone where the tunnel can't come up doesn't retry forever.
    var autoTries by remember { mutableIntStateOf(0) }
    LaunchedEffect(autoEnable, state.hasProfile, state.hasFailed, state.locked) {
        if (state.locked && state.hasProfile && (autoEnable || state.hasFailed) && autoTries < 2) {
            autoTries++
            viewModel.guard.autoEnableRequest.value = false
            onEnable()
        }
    }

    Column(
        Modifier
            .fillMaxSize()
            .auroraBackground()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Header(name = state.account?.name.orEmpty(), onOpenSettings = onOpenSettings)
        Spacer(Modifier.height(18.dp))

        if (state.dnsConflict) {
            WarningCard(
                title = stringResource(R.string.dns_conflict_title),
                body = stringResource(R.string.dns_conflict_body),
                action = stringResource(R.string.dns_conflict_action),
                onAction = {
                    runCatching { context.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS)) }
                },
            )
            Spacer(Modifier.height(16.dp))
        }

        if (state.otherVpn && !state.isOn) {
            WarningCard(
                title = stringResource(R.string.other_vpn_title),
                body = stringResource(R.string.other_vpn_body),
                action = stringResource(R.string.other_vpn_action),
                onAction = {
                    // Not running, so the guard isn't either — but open the
                    // allowance anyway in case it comes up meanwhile.
                    viewModel.guard.allowSetupScreens(com.weqaya.protect.guard.Guard.SetupScreen.Vpn)
                    runCatching { context.startActivity(Intent(Settings.ACTION_VPN_SETTINGS)) }
                },
            )
            Spacer(Modifier.height(16.dp))
        }

        HeroCard(
            state = state,
            onEnable = if (state.hasProfile) onEnable else null,
            onDisable = { viewModel.disableProtection(context) },
        )

        if (!state.hasProfile) {
            Spacer(Modifier.height(16.dp))
            NoProfileCard(onRefresh = viewModel::refresh)
        }

        if (!state.locked) {
            Spacer(Modifier.height(16.dp))
            UnlockedCard(onRelock = viewModel::relock)
        }

        if (state.hasProfile) {
            Spacer(Modifier.height(16.dp))
            StrengthCard(
                state = state,
                onEnable = onEnable,
                onAdmin = { viewModel.openAdmin(context) },
                onGuard = { viewModel.showDialog(HomeDialog.Guard) },
                onBattery = { viewModel.requestBatteryExemption(context) },
                onVendor = { viewModel.openVendorSettings(context) },
                onAlwaysOn = { viewModel.showDialog(HomeDialog.AlwaysOn) },
                onDns = { viewModel.showDialog(HomeDialog.Dns) },
            )
        }

        Spacer(Modifier.height(16.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            QuickAction(
                icon = Icons.Filled.Tune,
                label = stringResource(R.string.profiles_recustomize),
                sub = stringResource(R.string.home_edit_sub),
                enabled = state.hasProfile,
                modifier = Modifier.weight(1f),
                onClick = { state.selected?.let { onRecustomize(it.profileId) } },
            )
            // Other devices live in Settings; what a parent opens most is
            // proof that the protection is actually working.
            QuickAction(
                icon = Icons.Filled.Insights,
                label = stringResource(R.string.home_reports),
                sub = stringResource(R.string.home_reports_sub),
                modifier = Modifier.weight(1f),
                onClick = {
                    runCatching {
                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(REPORTS_URL)))
                    }
                },
            )
        }

        Spacer(Modifier.height(20.dp))
        ShareCard()
    }

    when (state.dialog) {
        HomeDialog.Guard -> GuardDialog(
            step = state.guardStep,
            restricted = state.guardRestricted,
            onAction = { viewModel.openGuardStep(context) },
            onSwitchWorks = { viewModel.openUsageAccess(context) },
            onAppInfo = { viewModel.openAppInfo(context) },
            onDismiss = { viewModel.showDialog(null) },
        )
        HomeDialog.AlwaysOn -> StepsDialog(
            title = stringResource(R.string.always_on_help_title),
            steps = stringResource(R.string.always_on_help_steps),
            onConfirm = { viewModel.openAlwaysOn(context) },
            onDismiss = { viewModel.showDialog(null) },
        )
        HomeDialog.Dns -> {
            val copied = stringResource(R.string.dns_help_copied)
            StepsDialog(
                title = stringResource(R.string.dns_help_title),
                steps = stringResource(R.string.dns_help_steps),
                code = state.selected?.dnsHostname,
                onConfirm = {
                    viewModel.openPrivateDns(context)
                    Toast.makeText(context, copied, Toast.LENGTH_SHORT).show()
                },
                onDismiss = { viewModel.showDialog(null) },
            )
        }
        null -> Unit
    }
}

/* ── Header ────────────────────────────────────────────────────────── */

@Composable
private fun Header(name: String, onOpenSettings: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().padding(top = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(44.dp).clip(RoundedCornerShape(15.dp)).background(BrandGradient),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                painter = painterResource(R.drawable.ic_shield),
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(24.dp),
            )
        }
        Spacer(Modifier.size(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                if (name.isNotBlank()) stringResource(R.string.home_greeting, name)
                else stringResource(R.string.app_name),
                style = MaterialTheme.typography.titleLarge,
                color = Brand800,
            )
            Text(
                stringResource(R.string.home_brand_sub),
                style = MaterialTheme.typography.bodySmall,
                color = Ink500,
            )
        }
        Box(
            Modifier
                .size(44.dp)
                .clip(RoundedCornerShape(15.dp))
                .background(Surface)
                .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), RoundedCornerShape(15.dp))
                .clickable(onClick = onOpenSettings),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                Icons.Filled.Settings,
                contentDescription = stringResource(R.string.settings_title),
                tint = Ink500,
                modifier = Modifier.size(21.dp),
            )
        }
    }
}

/* ── Hero ──────────────────────────────────────────────────────────── */

@Composable
private fun HeroCard(
    state: HomeUiState,
    onEnable: (() -> Unit)?,
    onDisable: () -> Unit,
) {
    val tint by animateColorAsState(
        targetValue = if (state.hasFailed) Alert50 else Surface,
        animationSpec = tween(450),
        label = "hero-tint",
    )

    Box(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(28.dp))
            .background(Brush.verticalGradient(listOf(tint, Surface)))
            .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), RoundedCornerShape(28.dp))
            .padding(horizontal = 20.dp, vertical = 24.dp),
    ) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            ShieldIndicator(state = state.protection)
            Spacer(Modifier.height(10.dp))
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
            Spacer(Modifier.height(4.dp))
            Text(
                text = when (state.protection) {
                    is ProtectionState.On -> stringResource(R.string.home_hint_on)
                    is ProtectionState.Connecting -> stringResource(R.string.home_hint_connecting)
                    is ProtectionState.Failed -> stringResource(R.string.home_hint_failed)
                    else -> stringResource(R.string.home_hint_off)
                },
                style = MaterialTheme.typography.bodyMedium,
                color = Ink500,
                textAlign = TextAlign.Center,
            )

            (state.protection as? ProtectionState.On)?.let { on ->
                Spacer(Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SincePill(on.since)
                    if (state.locked) LockedPill()
                }
            }

            if (onEnable != null) {
                when {
                    // Committed and running: no off switch.
                    state.locked && state.isOn -> Unit
                    state.isOn -> {
                        Spacer(Modifier.height(22.dp))
                        OutlinedButton(
                            onClick = onDisable,
                            shape = RoundedCornerShape(20.dp),
                            modifier = Modifier.fillMaxWidth().height(54.dp),
                        ) {
                            Text(stringResource(R.string.home_disable), style = MaterialTheme.typography.labelLarge)
                        }
                    }
                    else -> {
                        Spacer(Modifier.height(22.dp))
                        EnableButton(state, onEnable)
                    }
                }
            }
        }
    }
}

@Composable
private fun EnableButton(state: HomeUiState, onEnable: () -> Unit) {
    val connecting = state.protection is ProtectionState.Connecting
    GradientButton(
        text = stringResource(R.string.home_enable),
        onClick = onEnable,
        enabled = !connecting,
        loading = connecting,
        leadingIcon = {
            Icon(
                painter = painterResource(R.drawable.ic_shield),
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(20.dp),
            )
        },
    )
}

/** "محمي منذ ٣ يوم ٤ س" — the streak, refreshed on a slow tick. */
@Composable
private fun SincePill(since: Long) {
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(since) {
        while (true) {
            now = System.currentTimeMillis()
            delay(30_000)
        }
    }
    Box(
        Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(Mint50)
            .padding(horizontal = 14.dp, vertical = 6.dp),
    ) {
        Text(
            text = stringResource(R.string.home_since, formatDuration(now - since)),
            style = MaterialTheme.typography.labelMedium,
            color = Mint600,
        )
    }
}

@Composable
private fun LockedPill() {
    Row(
        Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(Ink50)
            .padding(horizontal = 12.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Filled.Lock, contentDescription = null, tint = Mint600, modifier = Modifier.size(14.dp))
        Spacer(Modifier.size(6.dp))
        Text(stringResource(R.string.home_locked_pill), style = MaterialTheme.typography.labelMedium, color = Mint600)
    }
}

/* ── Strength checklist ────────────────────────────────────────────── */

private data class Step(
    val done: Boolean,
    val title: String,
    val sub: String?,
    val onAction: () -> Unit,
)

@Composable
private fun StrengthCard(
    state: HomeUiState,
    onEnable: () -> Unit,
    onAdmin: () -> Unit,
    onGuard: () -> Unit,
    onBattery: () -> Unit,
    onVendor: () -> Unit,
    onAlwaysOn: () -> Unit,
    onDns: () -> Unit,
) {
    val steps = buildList {
        add(Step(state.isOn, stringResource(R.string.step_on), null, onEnable))
        add(Step(state.adminActive, stringResource(R.string.step_admin), stringResource(R.string.step_admin_sub), onAdmin))
        add(Step(state.guardEnabled, stringResource(R.string.step_guard), stringResource(R.string.step_guard_sub), onGuard))
        add(Step(state.batteryUnrestricted, stringResource(R.string.step_battery), stringResource(R.string.step_battery_sub), onBattery))
        state.vendorLabel?.let {
            add(Step(state.vendorDone, stringResource(R.string.step_vendor), stringResource(R.string.step_vendor_sub), onVendor))
        }
        // With Private DNS doing the work there's no tunnel to keep on.
        if (!state.nativeDns) {
            add(Step(state.alwaysOn, stringResource(R.string.step_always_on), stringResource(R.string.step_always_on_sub), onAlwaysOn))
        }
        // Only offered when the phone has the setting free to use.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && !state.dnsConflict) {
            add(Step(state.nativeDns, stringResource(R.string.step_dns), stringResource(R.string.step_dns_sub), onDns))
        }
    }
    val done = steps.count { it.done }

    WeqayaCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                stringResource(R.string.strength_title),
                style = MaterialTheme.typography.titleMedium,
                color = Brand800,
                modifier = Modifier.weight(1f),
            )
            Text(
                stringResource(R.string.strength_count, done, steps.size),
                style = MaterialTheme.typography.labelLarge,
                color = if (done == steps.size) Mint600 else Brand500,
            )
        }
        Spacer(Modifier.height(10.dp))
        LinearProgressIndicator(
            progress = { done.toFloat() / steps.size },
            modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(99.dp)),
            color = if (done == steps.size) Mint400 else Brand500,
            trackColor = Ink100,
        )
        if (done == steps.size) {
            Spacer(Modifier.height(10.dp))
            Text(stringResource(R.string.strength_full), style = MaterialTheme.typography.bodyMedium, color = Mint600)
        }
        Spacer(Modifier.height(6.dp))
        steps.forEach { step ->
            CheckRow(
                done = step.done,
                title = step.title,
                sub = step.sub,
                onAction = step.onAction.takeIf { !step.done },
            )
        }
    }
}

@Composable
private fun CheckRow(
    done: Boolean,
    title: String,
    sub: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(26.dp).clip(CircleShape).background(if (done) Mint400 else Ink100),
            contentAlignment = Alignment.Center,
        ) {
            if (done) {
                Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
            } else {
                Box(Modifier.size(8.dp).clip(CircleShape).background(Ink400))
            }
        }
        Spacer(Modifier.size(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                title,
                style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Bold),
                color = if (done) Mint600 else Brand800,
            )
            if (sub != null && !done) {
                Text(sub, style = MaterialTheme.typography.bodySmall, color = Ink500)
            }
        }
        if (onAction != null) {
            Spacer(Modifier.size(8.dp))
            OutlinedButton(
                onClick = onAction,
                shape = RoundedCornerShape(14.dp),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
            ) {
                Text(stringResource(R.string.step_action), style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}

@Composable
private fun StepsDialog(
    title: String,
    steps: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
    note: String? = null,
    code: String? = null,
    secondary: Pair<String, () -> Unit>? = null,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column {
                Text(steps, style = MaterialTheme.typography.bodyLarge, color = Brand800)
                if (code != null) {
                    Spacer(Modifier.height(12.dp))
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(Brand50)
                            .padding(12.dp),
                    ) {
                        Text(code, style = MaterialTheme.typography.bodyMedium, color = Brand800)
                    }
                }
                if (note != null) {
                    Spacer(Modifier.height(12.dp))
                    Text(note, style = MaterialTheme.typography.bodySmall, color = Ink500)
                }
                if (secondary != null) {
                    TextButton(onClick = secondary.second) { Text(secondary.first) }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onConfirm) { Text(stringResource(R.string.action_open_settings)) }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text(stringResource(R.string.action_cancel), color = Ink500) }
        },
        containerColor = MaterialTheme.colorScheme.surface,
    )
}

/* ── Other cards ───────────────────────────────────────────────────── */

@Composable
private fun UnlockedCard(onRelock: () -> Unit) {
    WeqayaCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.LockOpen, contentDescription = null, tint = Alert500, modifier = Modifier.size(22.dp))
            Spacer(Modifier.size(10.dp))
            Text(stringResource(R.string.home_unlocked_title), style = MaterialTheme.typography.titleMedium, color = Brand800)
        }
        Spacer(Modifier.height(6.dp))
        Text(stringResource(R.string.home_unlocked_body), style = MaterialTheme.typography.bodyMedium, color = Ink500)
        Spacer(Modifier.height(14.dp))
        GradientButton(text = stringResource(R.string.home_unlocked_action), onClick = onRelock)
    }
}

@Composable
private fun QuickAction(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    sub: String? = null,
    enabled: Boolean = true,
) {
    val shape = RoundedCornerShape(24.dp)
    Column(
        modifier
            .clip(shape)
            .background(Surface)
            .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), shape)
            .clickable(enabled = enabled, onClick = onClick)
            .padding(16.dp),
    ) {
        Box(
            Modifier.size(40.dp).clip(RoundedCornerShape(13.dp)).background(Brand50),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, tint = if (enabled) Brand500 else Ink400, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.height(10.dp))
        Text(label, style = MaterialTheme.typography.titleMedium, color = if (enabled) Brand800 else Ink400)
        if (sub != null) Text(sub, style = MaterialTheme.typography.bodySmall, color = Ink400)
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
        Text(text = stringResource(R.string.profiles_empty_body), style = MaterialTheme.typography.bodyMedium, color = Ink500)
        Spacer(Modifier.height(16.dp))
        OutlinedButton(onClick = onRefresh, modifier = Modifier.fillMaxWidth()) {
            Text(stringResource(R.string.profiles_refresh))
        }
    }
}

@Composable
private fun WarningCard(title: String, body: String, action: String, onAction: () -> Unit) {
    Box(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(Alert50)
            .padding(20.dp),
    ) {
        Column {
            Text(title, style = MaterialTheme.typography.titleMedium, color = Alert500)
            Spacer(Modifier.height(8.dp))
            Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
            Spacer(Modifier.height(16.dp))
            OutlinedButton(onClick = onAction, modifier = Modifier.fillMaxWidth()) { Text(action) }
        }
    }
}
