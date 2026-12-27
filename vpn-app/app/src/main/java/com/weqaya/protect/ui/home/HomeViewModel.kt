package com.weqaya.protect.ui.home

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weqaya.protect.MainActivity
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.guard.RequestCenter
import com.weqaya.protect.ui.settings.toShow
import com.weqaya.protect.util.openFirst
import com.weqaya.protect.vpn.OemPowerManager
import com.weqaya.protect.vpn.PrivateDnsDetector
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.WatchdogWorker
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import javax.inject.Inject

data class HomeUiState(
    val protection: ProtectionState = ProtectionState.Off,
    val account: Account? = null,
    val selected: Profile? = null,
    /** The other Private DNS that is really answering instead of us, if any. */
    val dnsBypass: String? = null,
    /** …and the protection of this account it belongs to, when it's one of ours. */
    val dnsBypassProfile: String? = null,
    /** Another VPN app is holding the slot, so protection can't start. */
    val otherVpn: Boolean = false,
    val locked: Boolean = true,

    /* ── Strength checklist ── */
    val adminActive: Boolean = false,
    val guardEnabled: Boolean = false,
    /** This phone lets the guard be switched on (see [Guard.guardOffered]). */
    val guardOffered: Boolean = false,
    /** Where the guided guard setup stands: the next thing to do. */
    val guardStep: GuardStep = GuardStep.UsageAccess,
    val batteryUnrestricted: Boolean = true,
    /** The maker, when its ROM has its own app-killer; OTHER otherwise. */
    val vendor: OemPowerManager.Vendor = OemPowerManager.Vendor.OTHER,
    val vendorDone: Boolean = false,
    val alwaysOn: Boolean = false,
    /** Private DNS points at this profile: protection outlives the app. */
    val nativeDns: Boolean = false,
    /** An answer to a request to stop or delete, until it's put away. */
    val answer: ReviewRequest? = null,
    /** We answered a message and they haven't opened it. */
    val unreadReply: Boolean = false,
    /** The walk-through, while it's open. */
    val flow: SetupFlow? = null,
) {
    val hasProfile: Boolean get() = selected != null
    val isOn: Boolean get() = protection is ProtectionState.On
    val hasFailed: Boolean get() = protection is ProtectionState.Failed
}

/**
 * The guard's two switches, in order. Offered only where both can be turned on directly:
 * nobody is ever sent to unlock Android's "restricted settings" for them.
 */
enum class GuardStep { UsageAccess, Overlay, Done }

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val controller: ProtectionController,
    private val profileRepo: ProfileRepository,
    private val auth: AuthRepository,
    private val privateDns: PrivateDnsDetector,
    private val oem: OemPowerManager,
    private val store: WeqayaStore,
    val guard: Guard,
    private val requests: RequestCenter,
    private val messages: MessageRepository,
) : ViewModel() {

    private companion object {
        const val REMIND_MS = 10 * 60_000L

        /** How long to watch for the switch they left to turn on. */
        const val WATCH_MS = 3 * 60_000L
        const val LOOK_MS = 700L
    }

    private val local = MutableStateFlow(HomeUiState())

    /** The step the user left for Settings to do, to tell if they came back with it done. */
    private var left: Pair<StepId, GuardStep>? = null

    /** Watches for the switch while they're in Settings. */
    private var watching: Job? = null

    /** When the walk-through last opened by itself. */
    private var remindedAt: Long? = null

    val state: StateFlow<HomeUiState> = combine(
        controller.state,
        profileRepo.selectedProfile,
        auth.account,
        controller.alwaysOn,
        local,
    ) { protection, selected, account, alwaysOn, ui ->
        ui.copy(
            protection = protection,
            selected = selected,
            account = account,
            alwaysOn = alwaysOn == true || ui.alwaysOn,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState(),
    )

    init {
        refresh()
        viewModelScope.launch { store.locked.collect { v -> local.update { it.copy(locked = v) } } }
        viewModelScope.launch { messages.unread.collect { v -> local.update { it.copy(unreadReply = v) } } }
        viewModelScope.launch { store.vendorDone.collect { v -> local.update { it.copy(vendorDone = v) } } }
        viewModelScope.launch {
            combine(controller.dnsBypass, profileRepo.cachedProfiles) { host, mine ->
                host to mine.firstOrNull { host != null && PrivateDnsDetector.sameProfile(host, it.dnsHostname) }?.displayName
            }.collect { (host, name) -> local.update { it.copy(dnsBypass = host, dnsBypassProfile = name) } }
        }
        viewModelScope.launch { controller.otherVpn.collect { v -> local.update { it.copy(otherVpn = v) } } }
        viewModelScope.launch {
            combine(requests.state, store.dismissedAnswers, store.locked) { reviews, dismissed, locked ->
                ReviewKind.entries.firstNotNullOfOrNull { kind ->
                    reviews.toShow(kind, dismissed, locked)?.takeIf { it.answeredAt != null && it.answerKey !in dismissed }
                }
            }.collect { v -> local.update { it.copy(answer = v) } }
        }
        // Before API 29 Always-on can't be read back, so the user's word counts.
        viewModelScope.launch {
            store.alwaysOnDone.collect { v ->
                local.update { it.copy(alwaysOn = v && Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) }
            }
        }
    }

    /** Re-read everything the user may have changed in system settings. */
    fun onResume() {
        controller.refreshAlwaysOn()
        viewModelScope.launch { requests.sync() }
        viewModelScope.launch { messages.check() }
        checkEnvironment(resuming = true)
    }

    fun refresh() {
        checkEnvironment()
        viewModelScope.launch { profileRepo.refresh() }
    }

    private fun checkEnvironment(resuming: Boolean = false) {
        viewModelScope.launch {
            val profile = profileRepo.selectedProfile.first()
            val step = guardStep()
            val admin = guard.isAdminActive()
            val offered = guard.guardOffered()
            local.update {
                it.copy(
                    guardStep = step,
                    nativeDns = profile != null && privateDns.alreadyProtectedBySystem(profile.dnsHostname),
                    adminActive = admin,
                    guardEnabled = guard.isGuardEnabled(),
                    guardOffered = offered,
                    batteryUnrestricted = oem.isIgnoringBatteryOptimizations(),
                    vendor = oem.vendor,
                )
            }
            // Back from Settings with the same step still open: say so kindly.
            val was = left
            if (resuming && was != null) {
                left = null
                watching?.cancel()
                local.update { ui ->
                    val missed = ui.flow?.step == was.first && (was.first != StepId.Guard || step == was.second)
                    ui.copy(flow = ui.flow?.copy(missed = missed))
                }
            }
        }
    }

    private fun guardStep(): GuardStep = when {
        !guard.hasUsageAccess() -> GuardStep.UsageAccess
        !guard.canDrawOverlays() -> GuardStep.Overlay
        else -> GuardStep.Done
    }

    /* ── Protection on / off ── */

    /** Call once VPN consent is in hand. */
    /** @return false when Android refused to start the service at all. */
    fun enableProtection(context: Context): Boolean {
        WatchdogWorker.schedule(context)
        return controller.start()
    }

    fun hasVpnConsent(): Boolean = controller.hasConsent()

    /** Only possible once the commitment has been lifted. */
    fun disableProtection(context: Context) {
        if (state.value.locked) return
        controller.stop(userInitiated = true)
        WatchdogWorker.cancel(context)
    }

    fun relock() {
        viewModelScope.launch { guard.relock() }
    }

    fun dismissAnswer() {
        val key = state.value.answer?.answerKey ?: return
        viewModelScope.launch { store.dismissAnswer(key) }
    }

    /* ── The walk-through ── */

    /** Open it at [step], or at the first thing still to do. */
    fun startFlow(step: StepId? = null) {
        val target = step ?: state.value.steps().firstOrNull { !it.second }?.first ?: return
        local.update { it.copy(flow = SetupFlow(target)) }
    }

    /**
     * Back in the app with an essential step still open: go straight to it. At most
     * every [REMIND_MS], and never over an answer or a reply they came to read.
     */
    fun remind() {
        val s = state.value
        if (!s.isOn || !s.locked || !s.exposed || s.flow != null || s.answer != null || s.unreadReply) return
        val now = SystemClock.elapsedRealtime()
        if (remindedAt?.let { now - it < REMIND_MS } == true) return
        remindedAt = now
        startFlow()
    }

    fun closeFlow() {
        left = null
        watching?.cancel()
        local.update { it.copy(flow = null) }
    }

    /** The next step still open after this one; the closing page when there's none. */
    fun nextStep() {
        val steps = state.value.steps()
        val at = steps.indexOfFirst { it.first == state.value.flow?.step }
        local.update { it.copy(flow = SetupFlow(steps.drop(at + 1).firstOrNull { s -> !s.second }?.first)) }
    }

    /** Open the system screen for the step on show. */
    fun openStep(activity: Context) {
        val step = state.value.flow?.step ?: return
        // Never reopen a page for something already on: all it offers is turning it off.
        if (state.value.steps().toMap()[step] == true) return
        val part = state.value.guardStep
        left = step to part
        local.update { it.copy(flow = SetupFlow(step, opened = true)) }
        val opened = when (step) {
            // Some makers have no page of their own for these, and open App info.
            StepId.Battery -> {
                guard.allowSetupScreens(Guard.SetupScreen.AppInfo)
                oem.requestIgnoreBatteryOptimizations(activity)
            }
            StepId.Vendor -> {
                guard.allowSetupScreens(Guard.SetupScreen.AppInfo)
                oem.openAutoStartSettings(activity)
            }
            StepId.Admin -> {
                guard.allowSetupScreens(Guard.SetupScreen.Admin)
                activity.openFirst(guard.adminIntent())
            }
            StepId.AlwaysOn -> {
                guard.allowSetupScreens(Guard.SetupScreen.Vpn)
                activity.openFirst(*vpnPages())
            }
            StepId.Guard -> openGuardStep(activity, part)
        }
        if (!opened) {
            // Nothing opened, so nothing will be come back from: offer help and a way on now.
            left = null
            local.update { it.copy(flow = SetupFlow(step, opened = true, missed = true)) }
            return
        }
        bringBackWhenDone(activity.applicationContext, step, part)
    }

    private fun openGuardStep(activity: Context, step: GuardStep): Boolean = when (step) {
        GuardStep.UsageAccess -> launchGuard(activity, guard.usageAccessIntent())
        GuardStep.Overlay -> launchGuard(activity, guard.overlayIntent())
        GuardStep.Done -> true
    }

    /**
     * The switch is on: bring them back here themselves, so nobody is left in Settings
     * wondering what's next. Android may refuse to; then they come back as they always did.
     * Battery and admin close their own page, and the maker's can't be read.
     */
    private fun bringBackWhenDone(app: Context, step: StepId, part: GuardStep) {
        watching?.cancel()
        if (step != StepId.Guard && step != StepId.AlwaysOn) return
        watching = viewModelScope.launch {
            withTimeoutOrNull(WATCH_MS) {
                do {
                    delay(LOOK_MS)
                    if (step == StepId.AlwaysOn) controller.refreshAlwaysOn()
                } while (if (step == StepId.Guard) guardStep() == part else controller.alwaysOn.value != true)
                val back = Intent(app, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                runCatching { app.startActivity(back) }
            }
        }
    }

    /** The guard's switch is grey on this phone: stop asking for it, and move on. */
    fun reportGreyed() {
        viewModelScope.launch {
            store.setGuardGrey()
            nextStep()
            checkEnvironment()
        }
    }

    private fun launchGuard(activity: Context, intent: Intent): Boolean {
        guard.allowSetupScreens(Guard.SetupScreen.Guard)
        guard.allowSetupScreens(Guard.SetupScreen.AppInfo)
        // Some phones only have the page that lists every app.
        return activity.openFirst(intent, Intent(intent.action), guard.appInfoIntent())
    }

    /** No phone lets us read these back, so the user's word is what counts. */
    fun confirmStep() {
        viewModelScope.launch {
            when (state.value.flow?.step) {
                StepId.Vendor -> store.setVendorDone()
                StepId.AlwaysOn -> store.setAlwaysOnDone()
                else -> Unit
            }
        }
    }

    /** Before API 29 Always-on can't be read back, so we ask. */
    val alwaysOnReadable: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
}

/** The VPN page, or the nearest page above it on phones that hide it. */
internal fun vpnPages() = arrayOf(
    Intent(Settings.ACTION_VPN_SETTINGS),
    Intent(Settings.ACTION_WIRELESS_SETTINGS),
    Intent(Settings.ACTION_SETTINGS),
)
