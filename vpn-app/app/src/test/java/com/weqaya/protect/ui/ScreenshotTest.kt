package com.weqaya.protect.ui

import android.app.Application
import android.graphics.Bitmap
import android.graphics.HardwareRenderer
import android.graphics.PixelFormat
import android.graphics.RenderNode
import android.media.ImageReader
import android.view.View
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.Message
import com.weqaya.protect.domain.model.MessageTopic
import com.weqaya.protect.domain.model.PendingOff
import com.weqaya.protect.domain.model.Profile
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.ProtectionState
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.ReviewStatus
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.SetupStep
import com.weqaya.protect.domain.model.StopReason
import com.weqaya.protect.domain.model.VolunteerOffer
import com.weqaya.protect.ui.components.AppLogos
import com.weqaya.protect.ui.components.BottomNav
import com.weqaya.protect.ui.components.ConfirmContent
import com.weqaya.protect.ui.components.LocalAppLogos
import com.weqaya.protect.ui.components.Mascot
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.SheetBody
import com.weqaya.protect.ui.components.Tab
import com.weqaya.protect.ui.contact.ContactActions
import com.weqaya.protect.ui.contact.ContactContent
import com.weqaya.protect.ui.contact.ContactUiState
import com.weqaya.protect.guard.GuardOverlay
import com.weqaya.protect.ui.guard.GuardCard
import com.weqaya.protect.ui.home.ConsentContent
import com.weqaya.protect.ui.home.GuardStep
import com.weqaya.protect.ui.home.HomeActions
import com.weqaya.protect.ui.home.HomeContent
import com.weqaya.protect.ui.home.HomeUiState
import com.weqaya.protect.ui.home.LocalPhoneLabels
import com.weqaya.protect.ui.home.PhoneLabels
import com.weqaya.protect.ui.home.SetupActions
import com.weqaya.protect.ui.home.SetupFlow
import com.weqaya.protect.ui.home.SetupFlowScreen
import com.weqaya.protect.ui.home.StepId
import com.weqaya.protect.ui.home.ShareCard
import com.weqaya.protect.ui.home.VolunteerCard
import com.weqaya.protect.ui.home.VpnPreview
import com.weqaya.protect.ui.info.AboutScreen
import com.weqaya.protect.ui.info.FaqScreen
import com.weqaya.protect.ui.login.LoginContent
import com.weqaya.protect.ui.login.LoginUiState
import com.weqaya.protect.ui.onboarding.OnboardingContent
import com.weqaya.protect.ui.questionnaire.QuestionnaireActions
import com.weqaya.protect.ui.questionnaire.QuestionnaireContent
import com.weqaya.protect.ui.questionnaire.QuestionnaireUiState
import com.weqaya.protect.ui.questionnaire.presetForAudience
import com.weqaya.protect.ui.recustomize.BlockingActions
import com.weqaya.protect.ui.recustomize.BlockingContent
import com.weqaya.protect.ui.recustomize.BlockingPage
import com.weqaya.protect.ui.recustomize.LockContent
import com.weqaya.protect.ui.recustomize.Locking
import com.weqaya.protect.ui.recustomize.RecustomizeUiState
import com.weqaya.protect.ui.recustomize.SwitchOffContent
import com.weqaya.protect.ui.login.COUNTRIES
import com.weqaya.protect.ui.login.PhoneAnswer
import com.weqaya.protect.ui.settings.AccountDraft
import com.weqaya.protect.ui.settings.EditAccountForm
import com.weqaya.protect.ui.settings.RequestForm
import com.weqaya.protect.ui.settings.RequestType
import com.weqaya.protect.ui.settings.SettingsActions
import com.weqaya.protect.ui.settings.SettingsContent
import com.weqaya.protect.ui.settings.SettingsUiState
import com.weqaya.protect.ui.setup.SetupGuideContent
import com.weqaya.protect.ui.setup.SetupGuideUiState
import com.weqaya.protect.ui.theme.Brand900
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Surface
import com.weqaya.protect.ui.theme.WeqayaTheme
import com.weqaya.protect.ui.volunteer.VolunteerContent
import com.weqaya.protect.ui.volunteer.VolunteerStep
import com.weqaya.protect.ui.volunteer.VolunteerUiState
import com.weqaya.protect.vpn.OemPowerManager
import com.weqaya.protect.vpn.VpnRefusal
import java.io.File
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Renders every screen, in the states that matter, to `build/screens/<name>.png`.
 *
 * Not a pixel comparison: it proves each screen composes, and leaves pictures to
 * look at without a phone. Sizes are deliberate — 360×760 is the common budget
 * phone, and the tall ones show a whole scrolling page at once.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(
    sdk = [34],
    application = Application::class,
    qualifiers = "ar-rEG-w360dp-h760dp-xhdpi",
)
class ScreenshotTest {

    @get:Rule val rule = createComposeRule()

    /** Stand-ins for the logos the site serves. Spotify's can't be had, so its name stands alone. */
    private val logos = object : AppLogos {
        override fun ready(id: String): ImageBitmap? = if (id == "spotify") null else {
            val color = android.graphics.Color.HSVToColor(floatArrayOf((id.hashCode() and 0xFF) * 1.4f, 0.75f, 0.85f))
            Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888).apply { eraseColor(color) }.asImageBitmap()
        }
        override suspend fun load(id: String): ImageBitmap? = null
    }

    private fun shot(name: String, tap: Offset? = null, after: Long = 1_200, content: @Composable () -> Unit) {
        // The mascot and halo never stop moving, so the clock is driven by hand.
        rule.mainClock.autoAdvance = false
        lateinit var view: View
        rule.setContent {
            view = LocalView.current
            WeqayaTheme { CompositionLocalProvider(LocalAppLogos provides logos) { Box(Modifier.fillMaxSize()) { content() } } }
        }
        rule.mainClock.advanceTimeBy(after)
        if (tap != null) {
            rule.onRoot().performTouchInput { click(Offset(tap.x * density, tap.y * density)) }
            rule.mainClock.advanceTimeBy(1_000)
        }
        val image = rule.runOnIdle { render(view.rootView) }
        val out = File("build/screens").apply { mkdirs() }
        File(out, "$name.png").outputStream().use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    /**
     * Compose's own `captureToImage` waits for a redraw that never comes while the
     * clock is held still, so draw the view directly — through the hardware path,
     * because shadows don't exist on a software canvas.
     */
    private fun render(view: View): Bitmap {
        val (w, h) = view.width to view.height
        val node = RenderNode("screen").apply { setPosition(0, 0, w, h) }
        view.draw(node.beginRecording(w, h))
        node.endRecording()
        return ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 1).use { reader ->
            val renderer = HardwareRenderer().apply {
                setSurface(reader.surface)
                setLightSourceGeometry(w / 2f, 0f, 1200f, 1600f)
                setLightSourceAlpha(0.04f, 0.19f)
                setContentRoot(node)
                createRenderRequest().setWaitForPresent(true).syncAndDraw()
            }
            val plane = reader.acquireNextImage().planes[0]
            val padded = Bitmap.createBitmap(plane.rowStride / plane.pixelStride, h, Bitmap.Config.ARGB_8888)
            padded.copyPixelsFromBuffer(plane.buffer)
            renderer.destroy()
            Bitmap.createBitmap(padded, 0, 0, w, h)
        }
    }

    @Composable
    private fun WithNav(tab: Tab, content: @Composable () -> Unit) = Column {
        Box(Modifier.weight(1f)) { content() }
        BottomNav(tab) {}
    }

    @Composable
    private fun Sheet(content: @Composable () -> Unit) =
        Box(Modifier.fillMaxSize().background(Surface).padding(top = 28.dp)) { SheetBody { content() } }

    private val profile = Profile("abc123", "abc123.dns.nextdns.io", "حمايتي")
    private val account = Account("1", "أحمد محمود", "+201001234567")
    private val off = HomeUiState(account = account, selected = profile, vendor = OemPowerManager.Vendor.SAMSUNG, batteryUnrestricted = false)
    private val on = off.copy(
        guardOffered = true,
        protection = ProtectionState.On(profile, System.currentTimeMillis() - 3 * 86_400_000L - 4 * 3_600_000L),
        batteryUnrestricted = true,
    )
    private val settings = ProfileSettings(
        categories = listOf("gambling", "dating"),
        services = listOf("tiktok", "snapchat", "tinder"),
        security = mapOf("threatIntelligenceFeeds" to true, "googleSafeBrowsing" to true),
        denylist = listOf("example.com", "badsite.net"),
    )
    private val blocking = RecustomizeUiState(loading = false, settings = settings, original = settings)
    private val guides = listOf(
        SetupGuide(
            "windows", "كمبيوتر ويندوز", 5,
            intro = "ستحتاج دقائق قليلة على الكمبيوتر.",
            steps = List(5) {
                SetupStep("افتح إعدادات الشبكة", "اضغط على [[Wifi]] ثم اكتب {{ipv4}} في خانة العنوان.")
            },
            values = mapOf("ipv4" to "45.90.28.0"),
            chosen = true,
        ),
        SetupGuide("android", "أندرويد", 2, steps = List(3) { SetupStep(detail = "") }),
        SetupGuide("iphone", "آيفون", 2, steps = List(2) { SetupStep(detail = "") }),
        SetupGuide("router", "الراوتر", 10, steps = List(11) { SetupStep(detail = "") }),
    )
    private fun quiz(step: Int, audience: String = "child"): QuestionnaireUiState {
        val p = presetForAudience(audience)
        return QuestionnaireUiState(step = step, audience = audience, block = p.block.toSet(), apps = p.apps.toSet())
    }

    @Test @Config(qualifiers = "+h500dp")
    fun faces() = shot("00-faces") {
        Column(Modifier.fillMaxSize().background(Canvas).padding(16.dp)) {
            Mood.entries.chunked(3).forEach { row ->
                Row { row.forEach { Mascot(it, Modifier.weight(1f).padding(12.dp)) } }
            }
            Row(Modifier.background(Brand900).padding(12.dp)) {
                listOf(24, 40, 64, 96).forEach { Mascot(Mood.Happy, Modifier.height(it.dp).padding(end = 8.dp)) }
            }
        }
    }

    /** The launcher icon as phones cut it: square-ish, round, and tinted. */
    @Test @Config(qualifiers = "+h200dp")
    fun launcherIcon() = shot("00-icon") {
        Row(Modifier.fillMaxSize().background(Canvas).padding(16.dp)) {
            listOf(RoundedCornerShape(22.dp), CircleShape).forEach { cut ->
                Box(Modifier.padding(end = 12.dp).size(96.dp).clip(cut)) {
                    listOf(R.drawable.ic_launcher_background, R.drawable.ic_launcher_foreground).forEach {
                        Image(painterResource(it), null, Modifier.requiredSize(144.dp))
                    }
                }
            }
            Box(Modifier.size(96.dp).clip(CircleShape).background(Brand900)) {
                Image(painterResource(R.drawable.ic_launcher_monochrome), null, Modifier.requiredSize(144.dp))
            }
        }
    }

    /** What a tap on the shield does: it laughs, and says something kind. */
    @Test fun homeTapped() = shot("12-home-tapped", tap = Offset(180f, 170f)) { HomeContent(on, HomeActions()) }

    /** They turned it on themselves: a small burst, caught mid-air. */
    @Test fun stepCheer() = shot("15-flow-done-cheer", after = 420) {
        SetupFlowScreen(on.copy(adminActive = true, flow = SetupFlow(StepId.Admin)), SetupFlow(StepId.Admin), SetupActions(), confirmAlwaysOn = false)
    }

    @Test fun welcome() = shot("01-welcome") { OnboardingContent({}, {}) }

    @Test @Config(qualifiers = "+w320dp-h568dp")
    fun welcomeSmall() = shot("01-welcome-small") { OnboardingContent({}, {}) }

    @Test fun audience() = shot("02-audience") { QuestionnaireContent(QuestionnaireUiState(), QuestionnaireActions()) }

    @Test @Config(qualifiers = "+h1050dp")
    fun block() = shot("03-block") { QuestionnaireContent(quiz(1), QuestionnaireActions()) }

    @Test @Config(qualifiers = "+h1200dp")
    fun apps() = shot("04-apps") { QuestionnaireContent(quiz(2), QuestionnaireActions()) }

    @Test @Config(fontScale = 1.4f, qualifiers = "+h1100dp")
    fun signupParent() = shot("06-signup-parent") { QuestionnaireContent(quiz(3).copy(audience = "child"), QuestionnaireActions()) }

    @Test fun signup() = shot("06-signup") { QuestionnaireContent(quiz(3), QuestionnaireActions()) }

    @Test @Config(qualifiers = "+h1050dp")
    fun signupHeard() = shot("06-signup-heard") { QuestionnaireContent(quiz(3).copy(heardFrom = "influencer"), QuestionnaireActions()) }

    @Test fun computing() = shot("07-computing") { QuestionnaireContent(quiz(3).copy(loading = true), QuestionnaireActions()) }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h568dp")
    fun audienceLargeFont() = shot("02-audience-large-font") { QuestionnaireContent(QuestionnaireUiState(), QuestionnaireActions()) }

    private val hour = 3_600_000L
    private val chat = listOf(
        Message("m1", false, "السلام عليكم، هل تعمل الحماية على نت الموبايل أيضًا؟", MessageTopic.Question, 1_766_500_000_000L),
        Message("m2", true, "وعليكم السلام أحمد. نعم، تعمل على الواي فاي وعلى نت الموبايل معًا.", null, 1_766_500_000_000L + hour),
        Message("m3", false, "شكرًا لكم", null, 1_766_500_000_000L + 2 * hour),
    )

    @Test fun contactNew() = shot("34-contact-new") {
        ContactContent(ContactUiState(messages = emptyList(), topic = MessageTopic.Idea), ContactActions())
    }

    private val helper = VolunteerOffer(
        listOf("setup"), age = "25-34", occupation = "employee", job = "مدرس", gender = "woman", city = "القاهرة",
        hours = "1-3", skills = listOf("design", "teaching"),
    )

    @Test @Config(qualifiers = "+h1000dp")
    fun volunteerAbout() = shot("35-volunteer-about") { VolunteerContent(VolunteerUiState(VolunteerStep.About, helper)) }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1250dp")
    fun volunteerAboutYoung() = shot("35-volunteer-about-young") {
        VolunteerContent(VolunteerUiState(VolunteerStep.About, VolunteerOffer(listOf("setup"), age = "under18", occupation = "student")))
    }

    @Test fun volunteer() = shot("35-volunteer") { VolunteerContent(VolunteerUiState(offer = VolunteerOffer(ways = listOf("setup")))) }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h568dp")
    fun volunteerFailed() = shot("35-volunteer-failed") {
        VolunteerContent(VolunteerUiState(VolunteerStep.Skills, helper, errorRes = R.string.volunteer_failed))
    }

    @Test fun volunteerDone() = shot("35-volunteer-done") { VolunteerContent(VolunteerUiState(sent = true)) }

    @Test fun volunteerOther() = shot("35-volunteer-other") { VolunteerContent(VolunteerUiState(offer = VolunteerOffer(ways = listOf("other")))) }

    @Test fun shareCard() = shot("37-share-card") { ShareCard() }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h860dp")
    fun shareCardLarge() = shot("37-share-card-large-font") { ShareCard() }

    @Test @Config(qualifiers = "+h860dp")
    fun volunteerCardPlain() = shot("35-volunteer-card") { VolunteerCard {} }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1250dp")
    fun volunteerCard() = shot("35-volunteer-card-large-font") { VolunteerCard {} }

    private val mine = PhoneAnswer("+201001234567")

    @Test fun contactPhone() = shot("34-contact-phone") {
        ContactContent(ContactUiState(messages = emptyList(), topic = MessageTopic.Problem, phone = mine), ContactActions())
    }

    @Test fun contactOtherPhone() = shot("34-contact-phone-other") {
        val other = mine.copy(same = false, country = COUNTRIES.first { it.code == "SY" }, national = "944123456")
        ContactContent(ContactUiState(messages = chat, draft = "عندي مشكلة", phone = other), ContactActions())
    }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h568dp")
    fun contactPhoneSmall() = shot("34-contact-phone-small") {
        ContactContent(ContactUiState(messages = chat, draft = "عندي مشكلة", phone = mine.copy(same = false)), ContactActions())
    }

    @Test @Config(qualifiers = "+h1250dp")
    fun volunteerPhone() = shot("35-volunteer-phone") {
        VolunteerContent(VolunteerUiState(VolunteerStep.Skills, helper, phone = mine))
    }

    @Test fun contactChat() = shot("34-contact-chat") { ContactContent(ContactUiState(messages = chat), ContactActions()) }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h568dp")
    fun contactFailed() = shot("34-contact-failed") {
        ContactContent(ContactUiState(messages = emptyList(), draft = "أريد أن أتطوع معكم", errorRes = R.string.contact_failed), ContactActions())
    }

    @Test @Config(qualifiers = "+h1000dp")
    fun homeReply() = shot("14-home-reply") { WithNav(Tab.Home) { HomeContent(on.copy(unreadReply = true), HomeActions()) } }

    @Test fun login() = shot("08-login") {
        LoginContent(LoginUiState(national = "1001234567", password = "12345678", errorRes = com.weqaya.protect.R.string.login_error_credentials))
    }

    @Test fun homeOff() = shot("09-home-off") { WithNav(Tab.Home) { HomeContent(off, HomeActions()) } }

    @Test @Config(qualifiers = "+h900dp")
    fun consentData() = shot("10-consent-data") { Sheet { ConsentContent(locks = true, onDecline = {}) {} } }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1200dp")
    fun consentDataLargeFont() = shot("10-consent-data-large-font") { Sheet { ConsentContent(locks = true, onDecline = {}) {} } }

    @Test @Config(qualifiers = "+h900dp")
    fun consent() = shot("10-consent") { Sheet { VpnPreview(locks = true) {} } }

    @Test fun homeOn() = shot("11-home-on") { WithNav(Tab.Home) { HomeContent(on, HomeActions()) } }

    @Test @Config(qualifiers = "+h1700dp")
    fun homeOnFull() = shot("12-home-on-full") { WithNav(Tab.Home) { HomeContent(on, HomeActions()) } }

    @Test @Config(qualifiers = "+h1000dp")
    fun homeFailed() = shot("13-home-failed") {
        WithNav(Tab.Home) { HomeContent(off.copy(protection = ProtectionState.Failed(StopReason.Killed), otherVpn = true), HomeActions()) }
    }

    /** Android didn't let protection start: each reason, and what helps. */
    private fun refused(name: String, why: VpnRefusal) = shot(name) { WithNav(Tab.Home) { HomeContent(off.copy(refusal = why), HomeActions()) } }

    @Test @Config(qualifiers = "+h1000dp") fun refusedDeclined() = refused("13-refused-declined", VpnRefusal.Declined)

    @Test @Config(qualifiers = "+h1000dp") fun refusedOther() = refused("13-refused-other-vpn", VpnRefusal.OtherVpn)

    @Test @Config(qualifiers = "+h1000dp") fun refusedClosed() = refused("13-refused-closed", VpnRefusal.Closed)

    @Test @Config(qualifiers = "+h1300dp") fun refusedNotAllowed() = refused("13-refused-not-allowed", VpnRefusal.NotAllowed)

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1500dp")
    fun refusedLargeFont() = refused("13-refused-large-font", VpnRefusal.NotAllowed)

    @Test @Config(qualifiers = "+h1000dp")
    fun homeDone() = shot("14-home-done") {
        val done = on.copy(vendorDone = true, adminActive = true, guardEnabled = true, nativeDns = true, locked = false)
        WithNav(Tab.Home) { HomeContent(done, HomeActions()) }
    }

    /**
     * Everything on and locked: the picture the website shows of the app. Taken while it winks,
     * as the logo does. Blinks start at random, so check that the other eye is open.
     */
    @Test @Config(qualifiers = "+h800dp")
    fun homeLocked() = shot("14-home-locked", after = 2_000) {
        val locked = on.copy(vendorDone = true, adminActive = true, guardEnabled = true, nativeDns = true, locked = true)
        WithNav(Tab.Home) { HomeContent(locked, HomeActions()) }
    }

    /** [english]: a phone set to English. Our words stay Arabic; the buttons' names don't. */
    private fun flow(name: String, step: StepId?, state: HomeUiState = on, flow: SetupFlow = SetupFlow(step), english: Boolean = false) =
        shot(name) {
            CompositionLocalProvider(LocalPhoneLabels provides PhoneLabels(arabic = !english)) {
                SetupFlowScreen(state, flow, SetupActions(), confirmAlwaysOn = true)
            }
        }

    @Test fun flowBattery() = flow("15-flow-battery", StepId.Battery, on.copy(batteryUnrestricted = false))

    @Test fun flowAdmin() = flow("15-flow-admin", StepId.Admin)

    @Test fun flowAdminEnglish() = flow("15-flow-admin-english", StepId.Admin, english = true)

    @Test fun flowAdminMissed() = flow("15-flow-admin-missed", StepId.Admin, flow = SetupFlow(StepId.Admin, opened = true, missed = true))

    @Test @Config(qualifiers = "+h1050dp")
    fun flowGuardUsage() = flow(
        "16-guard-1-usage", StepId.Guard, on.copy(guardStep = GuardStep.UsageAccess),
        SetupFlow(StepId.Guard, opened = true, missed = true),
    )

    @Test fun flowGuardOverlay() = flow("16-guard-2-overlay", StepId.Guard, on.copy(guardStep = GuardStep.Overlay), english = true)

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1300dp")
    fun flowGuardLargeFont() = flow("16-guard-large-font", StepId.Guard, on.copy(guardStep = GuardStep.UsageAccess), english = true)

    @Test fun flowSamsungEnglish() = flow("15-flow-samsung-english", StepId.Vendor, on.copy(vendor = OemPowerManager.Vendor.SAMSUNG), english = true)

    @Test fun flowAlwaysOnEnglish() = flow("15-flow-always-on-english", StepId.AlwaysOn, english = true)

    @Test fun flowSamsung() = flow("15-flow-samsung", StepId.Vendor, on.copy(vendor = OemPowerManager.Vendor.SAMSUNG))

    @Test fun flowHuawei() = flow("15-flow-huawei", StepId.Vendor, on.copy(vendor = OemPowerManager.Vendor.HUAWEI))

    @Test fun flowVendorAsk() = flow(
        "15-flow-vendor-ask", StepId.Vendor, on.copy(vendor = OemPowerManager.Vendor.TRANSSION),
        SetupFlow(StepId.Vendor, opened = true, missed = true),
    )

    @Test fun flowAlwaysOn() = flow("15-flow-always-on", StepId.AlwaysOn)

    @Test fun flowStepDone() = flow("15-flow-done", StepId.Admin, on.copy(adminActive = true))

    @Test fun flowFinish() = flow(
        "15-flow-finish", null,
        on.copy(vendorDone = true, adminActive = true, guardEnabled = true, nativeDns = true),
    )

    @Test fun flowPartial() = flow("15-flow-partial", null, on.copy(adminActive = true))

    @Test @Config(qualifiers = "+h1000dp")
    fun homeBypass() = shot("14-home-bypass") {
        WithNav(Tab.Home) { HomeContent(on.copy(dnsBypass = "dns.adguard.com"), HomeActions()) }
    }

    @Test @Config(qualifiers = "+h1000dp")
    fun homeOtherProtection() = shot("14-home-other") {
        WithNav(Tab.Home) { HomeContent(on.copy(dnsBypass = "abc123.dns.nextdns.io", dnsBypassProfile = "حماية البيت"), HomeActions()) }
    }

    @Test @Config(qualifiers = "+h950dp")
    fun blockingContent() = shot("17-blocking") { WithNav(Tab.Blocking) { BlockingContent(blocking, BlockingActions()) } }

    @Test @Config(qualifiers = "+h900dp")
    fun blockingApps() = shot("18-blocking-apps") {
        val edited = blocking.copy(settings = settings.withService("facebook", true))
        WithNav(Tab.Blocking) { BlockingContent(edited, BlockingActions(), BlockingPage.Apps) }
    }

    @Test fun blockingSitesLocked() = shot("19-blocking-sites-locked") {
        WithNav(Tab.Blocking) { BlockingContent(blocking.copy(locked = true), BlockingActions(), BlockingPage.Sites) }
    }

    @Test @Config(fontScale = 1.4f)
    fun blockingLargeFont() = shot("29-blocking-large-font") {
        WithNav(Tab.Blocking) { BlockingContent(blocking, BlockingActions(), BlockingPage.Apps) }
    }

    private val held = blocking.copy(
        locks = setOf(BlockItem(BlockItem.Kind.App, "tiktok"), BlockItem(BlockItem.Kind.Category, "gambling"), BlockItem(BlockItem.Kind.Site, "example.com")),
    )

    @Test @Config(qualifiers = "+h1100dp")
    fun blockingAppsLocked() = shot("36-lock-apps") { WithNav(Tab.Blocking) { BlockingContent(held.copy(saved = true), BlockingActions(), BlockingPage.Apps) } }

    @Test fun blockingContentLocked() = shot("36-lock-content") { WithNav(Tab.Blocking) { BlockingContent(held, BlockingActions()) } }

    @Test fun lockSheet() = shot("36-lock-sheet") {
        val items = blocking.lockable(BlockItem.Kind.App)
        Sheet { LockContent(Locking(BlockItem.Kind.App, items.take(1).toSet(), understood = true), items, BlockingActions()) {} }
    }

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1200dp")
    fun lockSheetLargeFont() = shot("36-lock-sheet-large-font") {
        Sheet { LockContent(Locking(BlockItem.Kind.App, failed = true), blocking.lockable(BlockItem.Kind.App), BlockingActions()) {} }
    }

    @Test fun lockHeld() = shot("36-lock-held") { Sheet { SwitchOffContent(BlockItem(BlockItem.Kind.App, "tiktok"), held, BlockingActions()) } }

    private val now = System.currentTimeMillis()
    private fun off(kind: BlockItem.Kind, id: String, agoHours: Int) =
        PendingOff(BlockItem(kind, id), now + (72 - agoHours) * 3_600_000L)
    private val waiting = blocking.copy(
        pending = listOf(
            off(BlockItem.Kind.Category, "gambling", 5),
            off(BlockItem.Kind.Category, "dating", 80),
            off(BlockItem.Kind.App, "tiktok", 5),
            off(BlockItem.Kind.App, "snapchat", 80),
            off(BlockItem.Kind.Site, "example.com", 5),
        ),
    )

    @Test @Config(qualifiers = "+h950dp")
    fun blockingWaiting() = shot("30-blocking-waiting") { WithNav(Tab.Blocking) { BlockingContent(waiting, BlockingActions()) } }

    @Test @Config(qualifiers = "+w320dp-h900dp", fontScale = 1.4f)
    fun blockingAppsWaiting() = shot("31-blocking-apps-waiting") {
        WithNav(Tab.Blocking) { BlockingContent(waiting, BlockingActions(), BlockingPage.Apps) }
    }

    @Test fun blockingSitesWaiting() = shot("32-blocking-sites-waiting") {
        WithNav(Tab.Blocking) { BlockingContent(waiting, BlockingActions(), BlockingPage.Sites) }
    }

    @Test @Config(qualifiers = "+h1000dp")
    fun switchOffSheets() = shot("33-switch-off") {
        Sheet {
            SwitchOffContent(BlockItem(BlockItem.Kind.App, "netflix"), waiting, BlockingActions())
            SwitchOffContent(BlockItem(BlockItem.Kind.App, "tiktok"), waiting, BlockingActions())
            SwitchOffContent(
                BlockItem(BlockItem.Kind.Category, "dating"),
                waiting.copy(askMessage = com.weqaya.protect.R.string.stop_need_internet),
                BlockingActions(),
            )
        }
    }

    @Test fun blockingSites() = shot("19-blocking-sites") {
        WithNav(Tab.Blocking) { BlockingContent(blocking.copy(locked = false, saved = true), BlockingActions(), BlockingPage.Sites) }
    }

    @Test @Config(qualifiers = "+h1200dp")
    fun blockingSafety() = shot("20-blocking-safety") {
        WithNav(Tab.Blocking) { BlockingContent(blocking, BlockingActions(), BlockingPage.Safety) }
    }

    @Test @Config(qualifiers = "+h1500dp")
    fun blockingSafetyAll() = shot("20-blocking-safety-all") {
        WithNav(Tab.Blocking) { BlockingContent(blocking.copy(showAdvanced = true), BlockingActions(), BlockingPage.Safety) }
    }

    @Test @Config(qualifiers = "+h1700dp")
    fun blockingAds() = shot("20-blocking-ads") {
        val ads = settings.copy(blocklists = listOf("nextdns-recommended"), natives = listOf("samsung"))
        WithNav(Tab.Blocking) { BlockingContent(blocking.copy(settings = ads, original = ads), BlockingActions(), BlockingPage.Ads) }
    }

    @Test @Config(qualifiers = "+w360dp-h700dp")
    fun blockingAdsNarrow() = shot("20-blocking-ads-360") {
        WithNav(Tab.Blocking) { BlockingContent(blocking, BlockingActions(), BlockingPage.Ads) }
    }

    @Test @Config(qualifiers = "+h900dp")
    fun devices() = shot("21-devices") {
        WithNav(Tab.Devices) { SetupGuideContent(SetupGuideUiState(loading = false, guides = guides)) }
    }

    @Test fun wizard() = shot("22-wizard") {
        SetupGuideContent(SetupGuideUiState(loading = false, guides = guides, openGuide = 0, step = 1))
    }

    @Test @Config(qualifiers = "+h1350dp")
    fun settings() = shot("23-settings") {
        WithNav(Tab.Settings) {
            SettingsContent(SettingsUiState(account = account, protection = on.protection, locked = true), SettingsActions())
        }
    }

    private fun request(kind: ReviewKind, status: ReviewStatus, reply: String = "", uninstall: Boolean = false) =
        ReviewRequest("1", kind, status, answeredAt = 5L.takeIf { reply.isNotEmpty() || status != ReviewStatus.Pending }, reply = reply, allowUninstall = uninstall)

    @Test @Config(qualifiers = "+h1700dp")
    fun settingsPending() = shot("24-settings-pending") {
        val reviews = Reviews(
            listOf(
                request(ReviewKind.Stop, ReviewStatus.Pending, "ما التطبيق الذي تحتاجه؟ ربما نفتحه لك بدون إيقاف الحماية."),
                request(ReviewKind.Delete, ReviewStatus.Pending).copy(eraseAt = 1_798_372_800_000L),
            ),
        )
        WithNav(Tab.Settings) {
            SettingsContent(SettingsUiState(account = account, protection = on.protection, locked = true, reviews = reviews), SettingsActions())
        }
    }

    @Test @Config(qualifiers = "+h1600dp")
    fun settingsApproved() = shot("24-settings-approved") {
        val reviews = Reviews(
            listOf(
                request(ReviewKind.Stop, ReviewStatus.Approved, "أوقفناها كما طلبت. بالتوفيق."),
                request(ReviewKind.Delete, ReviewStatus.Declined, "حسابك الآخر برقم مختلف. راسلنا لننقل الحماية إليه أولًا."),
            ),
        )
        WithNav(Tab.Settings) {
            SettingsContent(
                SettingsUiState(account = account, locked = false, reviews = reviews, adminActive = true, nativeDns = true),
                SettingsActions(),
            )
        }
    }

    private fun form(name: String, type: RequestType, reason: String? = null, error: Int? = null) =
        shot(name) { Sheet { RequestForm(type, busy = false, error = error, onSend = {}, onCancel = {}, initialReason = reason, knownPhone = "+201001234567") } }

    private fun edit(name: String, draft: AccountDraft, error: Int? = null) =
        shot(name) { Sheet { EditAccountForm(account, busy = false, error = error, onSave = {}, onForgot = {}, onCancel = {}, initial = draft) } }

    @Test fun editAccount() = edit("26-edit-account", AccountDraft.of(account))

    @Test @Config(qualifiers = "+h1000dp")
    fun editAccountAll() = edit(
        "26-edit-account-all",
        AccountDraft.of(account).copy(countryCode = "PS", national = "599123456", changePassword = true, password = "12345678", current = "abcdefgh"),
        R.string.account_wrong_password,
    )

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1100dp")
    fun editAccountSmall() = edit("26-edit-account-small", AccountDraft.of(account).copy(national = "1009999999"))

    @Test @Config(qualifiers = "+h1050dp")
    fun requestStop() = form("25-request-stop", RequestType.Stop, "blocked")

    @Test @Config(qualifiers = "+h1050dp")
    fun requestDelete() = form("25-request-delete", RequestType.Delete, "other", R.string.request_failed)

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1500dp")
    fun requestLargeFont() = form("25-request-large-font", RequestType.Stop, "internet")

    @Test @Config(qualifiers = "+h1300dp")
    fun homeAnswer() = shot("14-home-answer") {
        val answer = request(ReviewKind.Stop, ReviewStatus.Declined, "خذ يومًا، ولو ما زلت تحتاج الإيقاف أرسل طلبًا جديدًا.")
        WithNav(Tab.Home) { HomeContent(on.copy(answer = answer), HomeActions()) }
    }

    private fun card(name: String, tap: Offset? = null) =
        shot(name, tap = tap, after = 3_400) { GuardCard(GuardOverlay.LOCKED, Mood.Wink, {}, PaddingValues(top = 28.dp, bottom = 24.dp)) }

    @Test fun locked() = card("50-locked")

    /** Tapped, it laughs. */
    @Test fun lockedTapped() = card("50-locked-tapped", tap = Offset(180f, 210f))

    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h480dp")
    fun lockedSmall() = card("50-locked-small")

    @Test @Config(qualifiers = "+w760dp-h360dp-land")
    fun lockedSideways() = card("50-locked-land")

    @Test @Config(qualifiers = "+w800dp-h1280dp")
    fun lockedTablet() = card("50-locked-tablet")

    /** A switch no app can read, on a phone that may not have it: three answers must fit. */
    @Test @Config(fontScale = 1.4f, qualifiers = "+w320dp-h1100dp")
    fun flowVendorAskLargeFont() = flow(
        "15-flow-vendor-ask-large-font", StepId.Vendor, on.copy(vendor = OemPowerManager.Vendor.OPPO), SetupFlow(StepId.Vendor, opened = true),
    )

    @Test fun confirm() = shot("25-confirm") {
        Sheet { ConfirmContent("تسجيل الخروج؟", "ستتوقف الحماية على هذا الجهاز.", "تسجيل الخروج", "رجوع", {}, {}, danger = true) }
    }

    @Test fun faq() = shot("26-faq") { FaqScreen {} }

    @Test fun about() = shot("27-about") { AboutScreen {} }

    /** The audience skews older: nothing may be clipped at a large system font. */
    @Test @Config(fontScale = 1.4f, qualifiers = "+h1300dp")
    fun homeLargeFont() = shot("28-home-large-font") { WithNav(Tab.Home) { HomeContent(on, HomeActions()) } }
}
