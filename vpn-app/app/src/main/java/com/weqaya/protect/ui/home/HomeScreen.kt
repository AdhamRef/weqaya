package com.weqaya.protect.ui.home

import android.app.Activity
import android.content.Intent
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
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.rounded.Devices
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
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
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.ui.components.AppSheet
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.ListRow
import com.weqaya.protect.ui.components.MascotMessage
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.TrustCard
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.settings.RequestNotice
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.util.openFirst
import com.weqaya.protect.util.rememberOnResume
import kotlinx.coroutines.delay

/** Everything the home screen can ask for. */
data class HomeActions(
    val onEnable: () -> Unit = {},
    val onDisable: () -> Unit = {},
    val onRefresh: () -> Unit = {},
    val onRelock: () -> Unit = {},
    val onStep: (StepId) -> Unit = {},
    val onFixDns: () -> Unit = {},
    val onFixVpn: () -> Unit = {},
    /** Protection won't start: write to us, with the reason already in the message. */
    val onBlockedHelp: () -> Unit = {},
    val onContact: () -> Unit = {},
    val onVolunteer: (String?) -> Unit = {},
    val onDevices: () -> Unit = {},
    val onHelp: () -> Unit = {},
    val onDismissAnswer: () -> Unit = {},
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
    /** With the message already started, or null. */
    onOpenContact: (String?) -> Unit,
    onOpenVolunteer: (String?) -> Unit,
    /** The walk-through is open: it has its own buttons at the bottom. */
    onFlow: (Boolean) -> Unit,
    viewModel: HomeViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val autoEnable by viewModel.guard.autoEnableRequest.collectAsStateWithLifecycle()
    val context = LocalContext.current
    var consent by remember { mutableStateOf<Intent?>(null) }

    var visits by remember { mutableIntStateOf(0) }
    rememberOnResume {
        viewModel.onResume()
        visits++
    }

    fun toast(res: Int) = Toast.makeText(context, res, Toast.LENGTH_LONG).show()

    val consentLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        viewModel.guard.endSetup(Guard.SetupScreen.VpnConsent)
        // Trust the permission itself, not the result code: several ROMs report
        // RESULT_CANCELED even after the user tapped OK, and the tap then
        // looked like it did nothing at all.
        if (result.resultCode == Activity.RESULT_OK || viewModel.hasVpnConsent()) {
            if (!viewModel.enableProtection(context)) viewModel.startFailed()
        } else {
            viewModel.consentRefused()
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
        viewModel.consentAsked()
        runCatching { consentLauncher.launch(intent) }.onFailure { viewModel.consentMissing() }
    }

    fun enable(explain: Boolean) {
        // prepare() returns an Intent the first time and null once consent is held.
        val prepared = runCatching { android.net.VpnService.prepare(context) }
        val intent = prepared.getOrNull()
        when {
            // A ROM whose VPN system is broken: say so instead of doing nothing.
            prepared.isFailure -> viewModel.consentMissing()
            intent != null -> if (explain) consent = intent else launchConsent(intent)
            !viewModel.enableProtection(context) -> {
                viewModel.startFailed()
                toast(R.string.enable_failed)
            }
        }
    }

    // Back from the VPN page we sent them to: carry on where they stopped.
    var retry by remember { mutableStateOf(false) }
    rememberOnResume {
        if (retry) {
            retry = false
            enable(explain = false)
        }
    }

    // Committed and down — killed, revoked, or another VPN took over: bring it
    // straight back rather than waiting for a tap.
    // On Play, someone who disconnected in Settings turns it on again themselves.
    // Capped, so a phone where the tunnel can't come up doesn't retry forever.
    var autoTries by remember { mutableIntStateOf(0) }
    LaunchedEffect(autoEnable, state.hasProfile, state.hasFailed, state.locked) {
        if (BuildConfig.HARD_LOCK && state.locked && state.hasProfile && (autoEnable || state.hasFailed) && autoTries < 2) {
            autoTries++
            viewModel.guard.autoEnableRequest.value = false
            enable(explain = false)
        }
    }

    // Straight from "it's on" into locking it, while the reason is fresh, and again on
    // later visits until the essential steps are done. One tap closes it. The pause
    // lets them see it's on, and the phone's own state be read.
    LaunchedEffect(state.isOn, visits) {
        if (state.isOn) {
            delay(1_800)
            viewModel.remind()
        }
    }

    val flowOpen = state.flow != null
    DisposableEffect(flowOpen) {
        onFlow(flowOpen)
        onDispose { onFlow(false) }
    }
    state.flow?.let { flow ->
        CompositionLocalProvider(LocalPhoneLabels provides remember { PhoneLabels.of(context) }) {
            SetupFlowScreen(
                state,
                flow,
                SetupActions(
                    onOpen = { viewModel.openStep(context) },
                    onConfirm = viewModel::confirmStep,
                    onNext = viewModel::nextStep,
                    onClose = viewModel::closeFlow,
                    onRestart = { viewModel.startFlow() },
                    onGreyed = viewModel::reportGreyed,
                    onHelp = { onOpenContact(context.getString(R.string.flow_help_draft, context.getString(it.title))) },
                ),
                confirmAlwaysOn = !viewModel.alwaysOnReadable,
            )
        }
        return
    }

    HomeContent(
        state = state,
        actions = HomeActions(
            onEnable = { enable(explain = true) },
            onDisable = { viewModel.disableProtection(context) },
            onRefresh = viewModel::refresh,
            onRelock = viewModel::relock,
            onStep = viewModel::startFlow,
            onFixDns = { context.openFirst(Intent(Settings.ACTION_WIRELESS_SETTINGS), Intent(Settings.ACTION_SETTINGS)) },
            onFixVpn = {
                // Not running, so the guard isn't either — but open the
                // allowance anyway in case it comes up meanwhile.
                viewModel.guard.allowSetupScreens(Guard.SetupScreen.Vpn)
                retry = context.openFirst(*vpnPages())
            },
            onBlockedHelp = { onOpenContact(context.getString(R.string.blocked_help_draft)) },
            onContact = { onOpenContact(null) },
            onVolunteer = onOpenVolunteer,
            onDevices = onOpenDevices,
            onHelp = onOpenFaq,
            onDismissAnswer = viewModel::dismissAnswer,
        ),
    )

    consent?.let { intent ->
        AppSheet(onDismiss = { consent = null }) {
            ConsentContent(
                locks = state.locked,
                onDecline = { consent = null },
                onContinue = {
                    consent = null
                    launchConsent(intent)
                },
            )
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
            // They tapped our notification to read this.
            state.answer?.let { RequestNotice(it, state.nativeDns, onDismiss = actions.onDismissAnswer, onCancel = null) }

            if (state.unreadReply) {
                Notice(
                    title = stringResource(R.string.contact_reply_title),
                    text = stringResource(R.string.contact_reply_body),
                    icon = Icons.AutoMirrored.Rounded.Chat,
                    tone = NoticeTone.Next,
                ) { SecondaryButton(stringResource(R.string.contact_reply_open), actions.onContact) }
            }

            // Anything broken comes first: nothing below works until it's fixed.
            if (state.dnsBypass != null) {
                val ours = state.dnsBypassProfile
                Notice(
                    title = stringResource(if (ours != null) R.string.dns_ours_title else R.string.dns_conflict_title),
                    text = if (ours != null) stringResource(R.string.dns_ours_body, ours)
                    else stringResource(R.string.dns_conflict_body, state.dnsBypass),
                    icon = Icons.Rounded.ErrorOutline,
                    tone = if (ours != null && !state.locked) NoticeTone.Info else NoticeTone.Bad,
                ) { SecondaryButton(stringResource(R.string.dns_conflict_action), actions.onFixDns) }
            }
            state.obstacle?.let { RefusalNotice(it, state.selected?.dnsHostname, actions) }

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
                        Icons.AutoMirrored.Rounded.Chat,
                        stringResource(R.string.settings_support),
                        stringResource(R.string.home_contact_sub),
                        actions.onContact,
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
                // Asked for only once the app has done something worth helping or sharing.
                ShareCard()
                VolunteerCard(actions.onVolunteer)
            } else {
                // Before the tap that opens Android's VPN warning, the only useful
                // thing to say is why it's safe. Everything else can wait.
                TrustCard()
                if (state.locked && state.hasProfile) Notice(stringResource(R.string.lock_disclosure), Icons.Rounded.Lock)
                WeqayaCard(padding = 0.dp) {
                    ListRow(
                        Icons.AutoMirrored.Rounded.Chat,
                        stringResource(R.string.settings_support),
                        actions.onContact,
                        subtitle = stringResource(R.string.home_contact_sub),
                    )
                }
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
