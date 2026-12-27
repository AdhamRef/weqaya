package com.weqaya.protect.vpn

import android.app.Activity
import android.app.Application
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.VpnService
import android.os.UserManager
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.core.app.ActivityOptionsCompat
import androidx.lifecycle.Lifecycle
import com.weqaya.protect.data.local.SecureStore
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountEdit
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.model.OffStep
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.QuestionnaireResult
import com.weqaya.protect.domain.model.ReviewDraft
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.model.VolunteerOffer
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.Beat
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.domain.repository.ReviewRepository
import com.weqaya.protect.guard.Guard
import com.weqaya.protect.guard.GuardOverlay
import com.weqaya.protect.guard.OpenSteps
import com.weqaya.protect.guard.RequestCenter
import com.weqaya.protect.ui.home.HomeScreen
import com.weqaya.protect.ui.home.HomeViewModel
import com.weqaya.protect.ui.theme.WeqayaTheme
import com.weqaya.protect.vpn.VpnRefusal.Closed
import com.weqaya.protect.vpn.VpnRefusal.Declined
import com.weqaya.protect.vpn.VpnRefusal.NotAllowed
import com.weqaya.protect.vpn.VpnRefusal.OtherVpn
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowNetwork
import org.robolectric.shadows.ShadowNetworkCapabilities
import org.robolectric.shadows.ShadowSystemClock
import org.robolectric.shadows.ShadowVpnService
import java.time.Duration

/**
 * Android's approval page can close by itself, and says "cancelled" when it does. A
 * realme owner was told to try again, over and over, on a phone where that could never
 * work. These go through the real home screen, tap by tap.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], application = Application::class, qualifiers = "ar-w400dp-h2400dp-xhdpi")
class VpnRefusalTest {

    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val app: Application get() = rule.activity.application

    private val profile = Profile("abc123", "abc123.dns.nextdns.io", "حمايتي")

    private inner class Profiles : ProfileRepository {
        override val cachedProfiles = MutableStateFlow(listOf(profile))
        override val selectedProfile = MutableStateFlow<Profile?>(profile)
        override suspend fun refresh() = Outcome.Ok(listOf(profile))
        override suspend fun select(profile: Profile) = Unit
        override suspend fun loadSettings(nextDnsId: String) = Outcome.Failure.Unknown
        override suspend fun changeBlock(nextDnsId: String, item: BlockItem, step: OffStep) = Outcome.Failure.Unknown
        override suspend fun lockBlocks(nextDnsId: String, items: Set<BlockItem>) = Outcome.Failure.Unknown
        override suspend fun saveSettings(nextDnsId: String, settings: ProfileSettings) = Outcome.Failure.Unknown
        override suspend fun loadGuides(nextDnsId: String) = Outcome.Failure.Unknown
    }

    private class Devices : DeviceRepository {
        /** What the team's dashboard heard: running, and the steps or the reason. */
        val beats = mutableListOf<Pair<Boolean, List<String>>>()
        val stops = mutableListOf<StopReason>()
        val notes = mutableListOf<String>()
        override suspend fun note(kind: String, detail: String) { notes += "$kind:$detail" }
        override suspend fun deviceId() = "test"
        override fun isBatteryOptimizationDisabled() = true
        override suspend fun introduce() = Outcome.Ok(Unit)
        override suspend fun sendHeartbeat(nextDnsId: String?, vpnRunning: Boolean, openSteps: List<String>): Outcome<Beat> {
            beats += vpnRunning to openSteps
            return Outcome.Ok(Beat(null, false))
        }
        override suspend fun reportProtectionStopped(nextDnsId: String?, reason: StopReason): Outcome<Unit> {
            stops += reason
            return Outcome.Ok(Unit)
        }
        override val lastSyncAt = MutableStateFlow<Long?>(null)
        override val locked = MutableStateFlow(true)
        override val onboarded = MutableStateFlow(true)
        override suspend fun markOnboarded() = Unit
    }

    private class Messages : MessageRepository {
        override val unread = MutableStateFlow(false)
        override val phone = MutableStateFlow<String?>(null)
        override suspend fun open() = Outcome.Failure.Unknown
        override suspend fun send(id: String, topic: MessageTopic?, text: String, phone: String) = Outcome.Failure.Unknown
        override suspend fun volunteer(offer: VolunteerOffer, phone: String) = Outcome.Failure.Unknown
        override suspend fun check() = Unit
        override suspend fun heard(replyAt: Long?) = Unit
    }

    private class Auth : AuthRepository {
        override val isSignedIn = MutableStateFlow(false)
        override val account = MutableStateFlow<Account?>(Account("1", "أبو عمر", "+201000000000"))
        override suspend fun login(phone: String, password: String) = Outcome.Failure.Unknown
        override suspend fun register(name: String, phone: String, password: String, answers: QuestionnaireResult) = Outcome.Failure.Unknown
        override suspend fun update(edit: AccountEdit) = Outcome.Failure.Unknown
        override suspend fun signOut() = Unit
    }

    private class NoReviews : ReviewRepository {
        override suspend fun load() = Outcome.Ok(Reviews())
        override suspend fun send(draft: ReviewDraft) = Outcome.Ok(Reviews())
        override suspend fun cancel(kind: ReviewKind) = Outcome.Ok(Reviews())
        override suspend fun acknowledge(request: ReviewRequest) = Outcome.Ok(Reviews())
    }

    /** Android's approval page: how long it stays, and what it answers. */
    private inner class Page : ActivityResultRegistry(), ActivityResultRegistryOwner {
        var opened = 0
        var staysMs = 0L
        var approves = false
        override val activityResultRegistry = this
        override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {
            if (contract !is ActivityResultContracts.StartActivityForResult) return
            opened++
            ShadowSystemClock.advanceBy(Duration.ofMillis(staysMs))
            if (approves) ShadowVpnService.setPrepareResult(null)
            dispatchResult(requestCode, if (approves) Activity.RESULT_OK else Activity.RESULT_CANCELED, null)
        }
    }

    private val devices = Devices()
    private val page = Page()
    private var contacted: String? = null
    private lateinit var store: WeqayaStore
    private lateinit var controller: ProtectionController
    private lateinit var system: SystemProtection

    @Before fun open() {
        ShadowVpnService.setPrepareResult(Intent("approve"))
        val profiles = Profiles()
        val messages = Messages()
        val auth = Auth()
        val notifications = Notifications(app)
        val dns = PrivateDnsDetector(app)
        val oem = OemPowerManager(app)
        store = WeqayaStore(app, SecureStore(), Json)
        runBlocking { store.clearSession(); store.setLocked(true) }
        controller = ProtectionController(app)
        val guard = Guard(app, store, GuardOverlay(app))
        val requests = RequestCenter(app, NoReviews(), auth, store, guard, controller, notifications)
        system = SystemProtection(
            app, controller, profiles, dns, store, devices, OpenSteps(guard, controller, oem, store), requests, messages, notifications,
        )
        val model = HomeViewModel(controller, profiles, auth, dns, oem, store, guard, requests, messages, system, devices)
        rule.setContent {
            WeqayaTheme {
                CompositionLocalProvider(LocalActivityResultRegistryOwner provides page) {
                    HomeScreen({}, {}, { contacted = it }, {}, {}, model)
                }
            }
        }
    }

    /** Lets the app's main thread run between looks, which waitUntil alone doesn't. */
    private fun until(done: () -> Boolean) = rule.waitUntil(5_000) {
        rule.waitForIdle()
        done()
    }

    private fun see(text: String) {
        rule.waitUntil(5_000) { rule.onAllNodes(hasText(text)).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText(text).assertIsDisplayed()
    }

    private fun gone(text: String) = rule.onNodeWithText(text).assertDoesNotExist()

    private fun tap(text: String) {
        rule.waitUntil(5_000) { rule.onAllNodes(hasText(text)).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText(text).performClick()
    }

    /** What the person did, up to Android's own page. */
    private fun turnOn() {
        tap("شغّل الحماية")
        tap("أوافق")
        tap("موافق، شغّل الحماية")
        rule.waitForIdle()
    }

    private fun comeBack() {
        rule.activityRule.scenario.moveToState(Lifecycle.State.STARTED)
        rule.activityRule.scenario.moveToState(Lifecycle.State.RESUMED)
        rule.waitForIdle()
    }

    private fun privateDns(host: String?) {
        Settings.Global.putString(app.contentResolver, "private_dns_mode", if (host == null) "opportunistic" else "hostname")
        Settings.Global.putString(app.contentResolver, "private_dns_specifier", host)
    }

    @Test fun `judged by what the phone says, then by how fast the page closed`() {
        assertEquals(NotAllowed, VpnRefusal.judge(true, true, 5_000, null))
        assertEquals(OtherVpn, VpnRefusal.judge(false, true, 5_000, null))
        assertEquals(Closed, VpnRefusal.judge(false, false, 200, null))
        assertEquals(Declined, VpnRefusal.judge(false, false, 4_000, null))
        // Said OK and it still didn't start: asking for the same again helps nobody.
        assertEquals(Closed, VpnRefusal.judge(false, false, 4_000, Declined))
    }

    @Test fun `closed by itself - says what to change, and carries on when they come back`() {
        turnOn()
        see("موبايلك أغلق رسالة الموافقة")
        until { devices.beats.isNotEmpty() }
        assertEquals(false to listOf("vpnClosed"), devices.beats.last())

        // They switch the other app's Always-on off, and Android asks properly now.
        tap("فتح إعدادات VPN")
        assertEquals(Settings.ACTION_VPN_SETTINGS, shadowOf(rule.activity).nextStartedActivity.action)
        page.staysMs = 4_000
        page.approves = true
        comeBack()
        assertEquals(2, page.opened)
        val started = shadowOf(app).nextStartedService
        assertEquals(WeqayaVpnService.ACTION_START, started.action)
        controller.update(ProtectionState.On(profile, 1L))
        rule.waitForIdle()
        gone("موبايلك أغلق رسالة الموافقة")
    }

    @Test fun `another VPN is running - it is named as the reason`() {
        val caps = ShadowNetworkCapabilities.newInstance()
        shadowOf(caps).addTransportType(NetworkCapabilities.TRANSPORT_VPN)
        val network = ShadowNetwork.newInstance(77)
        val manager = shadowOf(app.getSystemService(ConnectivityManager::class.java))
        manager.addNetwork(network, null)
        manager.setNetworkCapabilities(network, caps)
        turnOn()
        see("تطبيق VPN آخر يمنع الحماية")
        // Private DNS under another tunnel can cut the phone off, so it isn't offered.
        gone("شغّلها من إعدادات الموبايل")
    }

    @Test fun `cancelled by hand - asks for the tap, and only their log hears`() {
        page.staysMs = 4_000
        turnOn()
        see("بقيت موافقة واحدة")
        until { devices.notes.isNotEmpty() }
        assertEquals(listOf("declined:"), devices.notes)
        assertTrue(devices.beats.isEmpty())
    }

    @Test fun `no VPN allowed at all - the phone's own setting protects it instead`() {
        shadowOf(app.getSystemService(UserManager::class.java))
            .setUserRestriction(android.os.Process.myUserHandle(), UserManager.DISALLOW_CONFIG_VPN, true)
        turnOn()
        see("موبايلك لا يسمح بتطبيقات VPN")
        rule.onNodeWithText("abc123.dns.nextdns.io", substring = true).assertIsDisplayed()

        privateDns("abc123.dns.nextdns.io")
        comeBack()
        see("الحماية تعمل الآن")
        assertTrue((controller.state.value as ProtectionState.On).native)
        // Never a service: without the permission Android would kill the app for it.
        assertNull(shadowOf(app).nextStartedService)
        assertTrue(runBlocking { store.systemOnly.first() })
        until { devices.beats.lastOrNull()?.first == true }

        // Changed back in Settings: said at once, never a green shield over nothing.
        privateDns(null)
        comeBack()
        until { devices.stops.isNotEmpty() }
        assertTrue(controller.state.value is ProtectionState.Failed)
    }

    @Test fun `help opens the chat with the problem written`() {
        shadowOf(app.getSystemService(UserManager::class.java))
            .setUserRestriction(android.os.Process.myUserHandle(), UserManager.DISALLOW_CONFIG_VPN, true)
        turnOn()
        rule.onNodeWithText("تحتاج مساعدة؟ راسلنا").performScrollTo().performClick()
        assertNotNull(contacted)
    }

    @Test fun `Private DNS alone never skips the ordinary way in`() {
        privateDns("abc123.dns.nextdns.io")
        comeBack()
        assertFalse(controller.state.value is ProtectionState.On)
        page.approves = true
        turnOn()
        assertEquals(WeqayaVpnService.ACTION_START, shadowOf(app).nextStartedService.action)
    }

    @Test fun `stopping never starts a service that isn't there`() {
        controller.update(ProtectionState.On(profile, 1L, native = true))
        controller.stop()
        assertNull(shadowOf(app).nextStartedService)
        assertEquals(ProtectionState.Off, controller.state.value)
    }
}
