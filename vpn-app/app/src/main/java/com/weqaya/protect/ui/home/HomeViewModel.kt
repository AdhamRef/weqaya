package com.weqaya.protect.ui.home

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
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
import com.weqaya.protect.vpn.OemPowerManager
import com.weqaya.protect.vpn.PrivateDnsDetector
import com.weqaya.protect.vpn.ProtectionController
import com.weqaya.protect.vpn.WatchdogWorker
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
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
    /** Android 15+ refuses the admin page too until "restricted settings" is allowed. */
    val adminBlocked: Boolean = false,
    val guardEnabled: Boolean = false,
    val guardPossible: Boolean = true,
    /** Where the guided guard setup stands: the next thing to do. */
    val guardStep: GuardStep = GuardStep.UsageAccess,
    /** Whether this phone needs the "restricted settings" detour at all. */
    val guardRestricted: Boolean = false,
    val batteryUnrestricted: Boolean = true,
    /** Android 13+: a switch can turn out grey for an app installed from a file. */
    val canBeRestricted: Boolean = false,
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
    /** How many days this protection has run; null until the server has counted. */
    val days: Int? = null,
    /** The walk-through, while it's open. */
    val flow: SetupFlow? = null,
) {
    val hasProfile: Boolean get() = selected != null
    val isOn: Boolean get() = protection is ProtectionState.On
    val hasFailed: Boolean get() = protection is ProtectionState.Failed
}

/**
 * The guard's setup, in the only order that works on Android 13+ for an app
 * installed from a file:
 *
 *  1. [TrySwitch] — tap the usage-access switch once. It's greyed out, but the
 *     attempt is what makes Android offer the way to unlock it.
 *  2. [AllowRestricted] — App info → ⋮ → "Allow restricted settings".
 *  3. [UsageAccess] — now the switch works: turn it on.
 *  4. [Overlay] — "display over other apps".
 *
 * Phones without the restriction skip straight to 3. Once 3 and 4 are on, the
 * guard covers both pages, so they stay on — locked enabled, not disabled.
 */
enum class GuardStep { TrySwitch, AllowRestricted, UsageAccess, Overlay, Done }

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
    }

    private val local = MutableStateFlow(HomeUiState())

    /** The step the user left for Settings to do, to tell if they came back with it done. */
    private var left: Pair<StepId, GuardStep>? = null

    /** That trip was to App info for the admin step, not to the admin page itself. */
    private var unlocking = false

    /** They said the switch is grey: show how to unlock it. */
    private var greyed = false

    /** They opened the admin page and came back without it on. */
    private var adminTried = false

    /** They said Android showed "restricted setting" instead of the admin page. */
    private var adminRefused = false

    /** When the walk-through last opened by itself. */
    private var remindedAt: Long? = null

    /** They've been to App info, where the unlock lives. */
    private var visitedAppInfo = false

    /** Sticky for the session: once the detour was needed, keep showing it ticked. */
    private var guardRestrictedSeen = false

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
        viewModelScope.launch { store.protectedDays.collect { v -> local.update { it.copy(days = v?.total) } } }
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
            if (step == GuardStep.TrySwitch || step == GuardStep.AllowRestricted) guardRestrictedSeen = true
            val admin = guard.isAdminActive()
            val adminBlocked = !admin && (
                adminRefused || adminTried &&
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM && guard.restrictedSettingsBlocked() == true
                )
            local.update {
                it.copy(
                    guardStep = step,
                    guardRestricted = guardRestrictedSeen,
                    nativeDns = profile != null && privateDns.alreadyProtectedBySystem(profile.dnsHostname),
                    adminActive = admin,
                    adminBlocked = adminBlocked,
                    guardEnabled = guard.isGuardEnabled(),
                    guardPossible = guard.guardPossible,
                    batteryUnrestricted = oem.isIgnoringBatteryOptimizations(),
                    vendor = oem.vendor,
                    canBeRestricted = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU,
                )
            }
            // Back from Settings with the same step still open: say so kindly.
            val was = left
            val wasUnlocking = unlocking
            if (resuming && was != null) {
                left = null
                unlocking = false
                local.update { ui ->
                    val missed = ui.flow?.step == was.first && when (was.first) {
                        StepId.Guard -> step == was.second
                        // The page that unlocks it says what to do; "try again" would mislead.
                        StepId.Admin -> !adminBlocked && !wasUnlocking
                        else -> true
                    }
                    ui.copy(flow = ui.flow?.copy(missed = missed))
                }
            }
        }
    }

    private fun guardStep(): GuardStep {
        val usage = guard.hasUsageAccess()
        val overlay = guard.canDrawOverlays()
        val blocked = guard.restrictedSettingsBlocked()
        val tried = guard.triedRestrictedSwitch
        return when {
            usage && overlay -> GuardStep.Done
            greyed -> GuardStep.AllowRestricted
            usage -> GuardStep.Overlay
            blocked == true && !tried -> GuardStep.TrySwitch
            blocked == true -> GuardStep.AllowRestricted
            // Can't read the restriction here: if a try didn't turn it on, the
            // switch was most likely grey — until they've been to unlock it.
            blocked == null && tried && !visitedAppInfo &&
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> GuardStep.AllowRestricted
            else -> GuardStep.UsageAccess
        }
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
        when (step) {
            // Some makers have no page of their own for these, and open App info.
            StepId.Battery -> {
                guard.allowSetupScreens(Guard.SetupScreen.AppInfo)
                oem.requestIgnoreBatteryOptimizations(activity)
            }
            StepId.Vendor -> {
                guard.allowSetupScreens(Guard.SetupScreen.AppInfo)
                oem.openAutoStartSettings(activity)
            }
            StepId.Admin -> if (state.value.adminBlocked) {
                // Back to the admin page next, whatever they did there: where the option
                // isn't found, this must not become a loop.
                adminRefused = false
                adminTried = false
                unlocking = true
                launchGuard(activity, guard.appInfoIntent())
            } else {
                adminTried = true
                guard.allowSetupScreens(Guard.SetupScreen.Admin)
                runCatching { activity.startActivity(guard.adminIntent()) }
            }
            StepId.AlwaysOn -> {
                guard.allowSetupScreens(Guard.SetupScreen.Vpn)
                runCatching { activity.startActivity(Intent(Settings.ACTION_VPN_SETTINGS)) }
            }
            StepId.Guard -> openGuardStep(activity, part)
        }
    }

    private fun openGuardStep(activity: Context, step: GuardStep) {
        when (step) {
            GuardStep.TrySwitch, GuardStep.UsageAccess -> openUsageAccess(activity)
            GuardStep.AllowRestricted -> {
                visitedAppInfo = true
                greyed = false
                launchGuard(activity, guard.appInfoIntent())
            }
            GuardStep.Overlay -> launchGuard(activity, guard.overlayIntent())
            GuardStep.Done -> Unit
        }
    }

    /**
     * The usage-access switch. Tapping it once, even grey, is also what makes
     * "Allow restricted settings" appear in App info.
     */
    fun openUsageAccess(activity: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) guard.triedRestrictedSwitch = true
        launchGuard(activity, guard.usageAccessIntent())
    }

    /** "The switch is grey", or Android refused the page: show how to unlock it. */
    fun reportGreyed() {
        if (state.value.flow?.step == StepId.Admin) adminRefused = true else greyed = true
        local.update { it.copy(flow = it.flow?.copy(missed = false)) }
        checkEnvironment()
    }

    private fun launchGuard(activity: Context, intent: Intent) {
        guard.allowSetupScreens(Guard.SetupScreen.Guard)
        guard.allowSetupScreens(Guard.SetupScreen.AppInfo)
        runCatching { activity.startActivity(intent) }
            .onFailure { runCatching { activity.startActivity(guard.appInfoIntent()) } }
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
