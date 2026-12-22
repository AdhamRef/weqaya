package com.weqaya.protect.ui.home

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Devices
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Insights
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.ui.components.AppSheet
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.MascotMessage
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.TrustCard
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.util.rememberOnResume
import com.weqaya.protect.vpn.OemPowerManager

/** The web dashboard: blocked counts and activity for every protection. */
private const val REPORTS_URL = "https://weekaya.com/dashboard"

/** Everything the home screen can ask for. */
data class HomeActions(
    val onEnable: () -> Unit = {},
    val onDisable: () -> Unit = {},
    val onRefresh: () -> Unit = {},
    val onRelock: () -> Unit = {},
    val onStep: (StepId) -> Unit = {},
    val onFixDns: () -> Unit = {},
    val onFixVpn: () -> Unit = {},
    val onReports: () -> Unit = {},
    val onDevices: () -> Unit = {},
    val onHelp: () -> Unit = {},
)

/**
 * Home: am I protected, and what's the one thing to do next?
 *
 * This half owns the plumbing — consent, permissions, system screens.
 * [HomeContent] owns what's drawn.
 */
@Composable
fun HomeScreen(
    onOpenFaq: () -> Unit,
    onOpenDevices: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val autoEnable by viewModel.guard.autoEnableRequest.collectAsStateWithLifecycle()
    val context = LocalContext.current
    var consent by remember { mutableStateOf<Intent?>(null) }

    rememberOnResume { viewModel.onResume() }

    fun toast(res: Int) = Toast.makeText(context, res, Toast.LENGTH_LONG).show()

    val consentLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        // Trust the permission itself, not the result code: several ROMs report
        // RESULT_CANCELED even after the user tapped OK, and the tap then
        // looked like it did nothing at all.
        if (result.resultCode == Activity.RESULT_OK || viewModel.hasVpnConsent()) {
            viewModel.enableProtection(context)
        } else {
            toast(R.string.consent_denied)
        }
    }

    val notificationLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { }

    // Asked once protection is on — when "we'll tell you if it stops" means
    // something — rather than on top of a screen the user hasn't read yet.
    LaunchedEffect(state.isOn) {
        if (state.isOn && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationLauncher.launch(android.Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    fun launchConsent(intent: Intent) {
        // Our own consent prompt; the guard covers anyone else's.
        viewModel.guard.allowSetupScreens(Guard.SetupScreen.VpnConsent)
        runCatching { consentLauncher.launch(intent) }.onFailure { toast(R.string.enable_failed) }
    }

    fun enable(explain: Boolean) {
        // prepare() returns an Intent the first time and null once consent is held.
        val prepared = runCatching { android.net.VpnService.prepare(context) }
        val intent = prepared.getOrNull()
        when {
            // A ROM whose VPN system is broken: say so instead of doing nothing.
            prepared.isFailure -> toast(R.string.enable_failed)
            intent != null -> if (explain) consent = intent else launchConsent(intent)
            !viewModel.enableProtection(context) -> toast(R.string.enable_failed)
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
            enable(explain = false)
        }
    }

    HomeContent(
        state = state,
        actions = HomeActions(
            onEnable = { enable(explain = true) },
            onDisable = { viewModel.disableProtection(context) },
            onRefresh = viewModel::refresh,
            onRelock = viewModel::relock,
            onStep = { step ->
                when (step) {
                    StepId.Battery -> viewModel.requestBatteryExemption(context)
                    StepId.Vendor -> viewModel.showDialog(HomeDialog.Vendor)
                    StepId.AlwaysOn -> viewModel.showDialog(HomeDialog.AlwaysOn)
                    StepId.Admin -> viewModel.openAdmin(context)
                    StepId.Guard -> viewModel.showDialog(HomeDialog.Guard)
                    StepId.Dns -> viewModel.showDialog(HomeDialog.Dns)
                }
            },
            onFixDns = { runCatching { context.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS)) } },
            onFixVpn = {
                // Not running, so the guard isn't either — but open the
                // allowance anyway in case it comes up meanwhile.
                viewModel.guard.allowSetupScreens(Guard.SetupScreen.Vpn)
                runCatching { context.startActivity(Intent(Settings.ACTION_VPN_SETTINGS)) }
            },
            onReports = {
                runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(REPORTS_URL))) }
            },
            onDevices = onOpenDevices,
            onHelp = onOpenFaq,
        ),
    )

    consent?.let { intent ->
        AppSheet(onDismiss = { consent = null }) {
            ConsentContent(
                locks = state.locked,
                onContinue = {
                    consent = null
                    launchConsent(intent)
                },
            )
        }
    }

    state.dialog?.let { dialog ->
        AppSheet(onDismiss = { viewModel.showDialog(null) }) {
            when (dialog) {
                HomeDialog.Guard -> GuardContent(
                    step = state.guardStep,
                    restricted = state.guardRestricted,
                    onAction = { viewModel.openGuardStep(context) },
                    onSwitchWorks = { viewModel.openUsageAccess(context) },
                    onAppInfo = { viewModel.openAppInfo(context) },
                )
                HomeDialog.Vendor -> StepsContent(
                    title = stringResource(R.string.step_vendor),
                    steps = stringResource(
                        if (state.vendorLabel == OemPowerManager.Vendor.SAMSUNG.label) R.string.vendor_steps_samsung
                        else R.string.vendor_steps,
                    ),
                    onConfirm = { viewModel.openVendorSettings(context) },
                    onDone = viewModel::confirmVendor,
                )
                HomeDialog.AlwaysOn -> StepsContent(
                    title = stringResource(R.string.always_on_help_title),
                    steps = stringResource(R.string.always_on_help_steps),
                    onConfirm = { viewModel.openAlwaysOn(context) },
                    onDone = (viewModel::confirmAlwaysOn).takeIf { !viewModel.alwaysOnReadable },
                )
                HomeDialog.Dns -> {
                    val copied = stringResource(R.string.dns_help_copied)
                    StepsContent(
                        title = stringResource(R.string.dns_help_title),
                        steps = stringResource(R.string.dns_help_steps),
                        code = state.selected?.dnsHostname,
                        onConfirm = {
                            viewModel.openPrivateDns(context)
                            Toast.makeText(context, copied, Toast.LENGTH_SHORT).show()
                        },
                    )
                }
            }
        }
    }
}

@Composable
fun HomeContent(state: HomeUiState, actions: HomeActions) {
    Column(
        Modifier.fillMaxSize().background(Canvas).verticalScroll(rememberScrollState()),
    ) {
        HomeHero(state, actions)

        Column(
            Modifier.fillMaxWidth().padding(horizontal = Gutter).padding(top = 20.dp, bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Anything broken comes first: nothing below works until it's fixed.
            if (state.dnsConflict) {
                Notice(
                    title = stringResource(R.string.dns_conflict_title),
                    text = stringResource(R.string.dns_conflict_body),
                    icon = Icons.Rounded.ErrorOutline,
                    tone = NoticeTone.Bad,
                ) { SecondaryButton(stringResource(R.string.dns_conflict_action), actions.onFixDns) }
            }
            if (state.otherVpn && !state.isOn) {
                Notice(
                    title = stringResource(R.string.other_vpn_title),
                    text = stringResource(R.string.other_vpn_body),
                    icon = Icons.Rounded.ErrorOutline,
                    tone = NoticeTone.Bad,
                ) { SecondaryButton(stringResource(R.string.other_vpn_action), actions.onFixVpn) }
            }

            if (!state.hasProfile) {
                WeqayaCard {
                    MascotMessage(
                        mood = Mood.Focus,
                        text = stringResource(R.string.profiles_empty_body),
                        action = stringResource(R.string.profiles_refresh),
                        onAction = actions.onRefresh,
                    )
                }
            }

            if (state.isOn) {
                if (!state.locked) {
                    Notice(
                        title = stringResource(R.string.home_unlocked_title),
                        text = stringResource(R.string.home_unlocked_body),
                        icon = Icons.Rounded.LockOpen,
                        tone = NoticeTone.Next,
                    ) { SecondaryButton(stringResource(R.string.home_unlocked_action), actions.onRelock) }
                }
                StrengthCard(state, actions.onStep)
                Row(
                    Modifier.fillMaxWidth().height(IntrinsicSize.Min),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Shortcut(
                        Icons.Rounded.Insights,
                        stringResource(R.string.home_reports),
                        stringResource(R.string.home_reports_sub),
                        actions.onReports,
                        Modifier.weight(1f).fillMaxHeight(),
                    )
                    Shortcut(
                        Icons.Rounded.Devices,
                        stringResource(R.string.home_family),
                        stringResource(R.string.home_family_sub),
                        actions.onDevices,
                        Modifier.weight(1f).fillMaxHeight(),
                    )
                }
                // Asked for only once the app has done something worth sharing.
                ShareCard()
            } else {
                // Before the tap that opens Android's VPN warning, the only useful
                // thing to say is why it's safe. Everything else can wait.
                TrustCard()
                if (state.locked && state.hasProfile) Notice(stringResource(R.string.lock_disclosure), Icons.Rounded.Lock)
            }
        }
    }
}

@Composable
private fun Shortcut(icon: ImageVector, title: String, sub: String, onClick: () -> Unit, modifier: Modifier) {
    WeqayaCard(modifier, padding = 16.dp, onClick = onClick) {
        IconTile(icon)
        Spacer(Modifier.height(12.dp))
        Text(title, style = MaterialTheme.typography.titleMedium, color = Brand800)
        Text(sub, style = MaterialTheme.typography.bodySmall, color = Ink600)
    }
}
