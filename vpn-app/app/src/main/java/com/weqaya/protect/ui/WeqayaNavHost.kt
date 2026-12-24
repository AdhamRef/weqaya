package com.weqaya.protect.ui

import android.net.Uri
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.weqaya.protect.ui.components.BottomNav
import com.weqaya.protect.ui.components.Tab
import com.weqaya.protect.ui.contact.ContactScreen
import com.weqaya.protect.ui.volunteer.VolunteerScreen
import com.weqaya.protect.ui.home.HomeScreen
import com.weqaya.protect.ui.info.AboutScreen
import com.weqaya.protect.ui.info.FaqScreen
import com.weqaya.protect.ui.login.LoginScreen
import com.weqaya.protect.ui.onboarding.OnboardingScreen
import com.weqaya.protect.ui.questionnaire.QuestionnaireScreen
import com.weqaya.protect.ui.pause.PauseScreen
import com.weqaya.protect.ui.recustomize.RecustomizeScreen
import com.weqaya.protect.ui.settings.SettingsScreen
import com.weqaya.protect.ui.setup.SetupGuideScreen
import com.weqaya.protect.ui.theme.StatusBarIcons

object Routes {
    const val ONBOARDING = "onboarding"
    const val QUESTIONNAIRE = "questionnaire"
    const val LOGIN = "login"
    const val HOME = "home"
    const val SETTINGS = "settings"
    const val FAQ = "faq"
    const val ABOUT = "about"
    const val BLOCKING = "blocking"
    const val SETUP = "setup"
    const val CONTACT = "contact"
    const val VOLUNTEER = "volunteer"
    const val PAUSE = "pause"
}

private fun routeFor(dest: StartDest): String = when (dest) {
    StartDest.ONBOARDING -> Routes.ONBOARDING
    StartDest.LOGIN -> Routes.LOGIN
    StartDest.HOME -> Routes.HOME
}

private val TAB_ROUTES = mapOf(
    Routes.HOME to Tab.Home,
    Routes.BLOCKING to Tab.Blocking,
    Routes.SETUP to Tab.Devices,
    Routes.SETTINGS to Tab.Settings,
)

/**
 * Signed out: welcome → questions → home, or login → home.
 * Signed in: four tabs, with help and about pushed on top.
 *
 * The start destination is decided by [RootViewModel] from persisted state
 * rather than by always landing somewhere and redirecting: a signed-in user
 * must see their shield immediately, and a returning-but-signed-out user must
 * not be re-shown the welcome.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WeqayaNavHost(
    /** The «وقفة» notification was tapped. */
    pauseAsked: Boolean = false,
    onPauseOpened: () -> Unit = {},
    navController: NavHostController = rememberNavController(),
    rootViewModel: RootViewModel = hiltViewModel(),
) {
    val start by rootViewModel.start.collectAsStateWithLifecycle()

    // Null = still reading DataStore. Render nothing rather than guess and flash
    // the wrong screen — it's a few milliseconds behind the splash.
    val resolved = start ?: return

    // Capture the first resolved destination once. Later flag changes (e.g. after
    // the welcome marks itself seen) must not rebuild the graph and reset where
    // the user is; navigation from here on is explicit, via the callbacks below.
    val startRoute = remember { routeFor(resolved) }

    val entry by navController.currentBackStackEntryAsState()
    val route = entry?.destination?.route ?: startRoute
    val tab = TAB_ROUTES[route]
    // The wizards have their own bottom bar; two stacked would bury the steps.
    var wizardOpen by remember { mutableStateOf(false) }

    StatusBarIcons(light = (route == Routes.HOME && !wizardOpen) || route == Routes.ONBOARDING || route == Routes.QUESTIONNAIRE || route == Routes.PAUSE)

    /** Replace everything: used where nothing behind is worth returning to. */
    fun switchTo(target: String) {
        navController.navigate(target) {
            popUpTo(0) { inclusive = true }
            launchSingleTop = true
        }
        // Tabs left in the background belong to the account that opened them.
        TAB_ROUTES.keys.forEach { navController.clearBackStack(it) }
    }

    // Signed out from outside the UI: the account was deleted while the app was open.
    LaunchedEffect(resolved) {
        if (resolved != StartDest.HOME && tab != null) switchTo(Routes.LOGIN)
    }

    // On top of whatever was open, so closing it returns there. Signed out there is
    // no protection for it to speak of.
    LaunchedEffect(pauseAsked) {
        if (!pauseAsked) return@LaunchedEffect
        if (resolved == StartDest.HOME) navController.navigate(Routes.PAUSE) { launchSingleTop = true }
        onPauseOpened()
    }

    /** Tabs keep their own state, and Back from any of them leads home. */
    fun openTab(target: Tab) {
        navController.navigate(TAB_ROUTES.entries.first { it.value == target }.key) {
            popUpTo(Routes.HOME) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    /** With a first line already written, or none. */
    fun openContact(draft: String? = null) =
        navController.navigate(Routes.CONTACT + draft?.let { "?draft=${Uri.encode(it)}" }.orEmpty()) { launchSingleTop = true }

    /** With a way to help already picked, or none. */
    fun openVolunteer(way: String? = null) =
        navController.navigate(Routes.VOLUNTEER + way?.let { "?way=$it" }.orEmpty()) { launchSingleTop = true }

    Column(Modifier.fillMaxSize()) {
        NavHost(
            navController = navController,
            startDestination = startRoute,
            modifier = Modifier.weight(1f),
            // Rises a little as it appears. Going back, it settles down instead.
            enterTransition = { fadeIn(tween(260)) + slideInVertically(tween(320, easing = FastOutSlowInEasing)) { it / 28 } },
            exitTransition = { fadeOut(tween(120)) },
            popEnterTransition = { fadeIn(tween(260)) },
            popExitTransition = { fadeOut(tween(160)) + slideOutVertically(tween(220)) { it / 28 } },
        ) {
            composable(Routes.ONBOARDING) {
                OnboardingScreen(
                    // The welcome stays behind the questions, so Back from the
                    // first one returns here rather than closing the app.
                    onHaveAccount = { navController.navigate(Routes.LOGIN) },
                    onNewUser = { navController.navigate(Routes.QUESTIONNAIRE) },
                )
            }

            composable(Routes.QUESTIONNAIRE) {
                QuestionnaireScreen(
                    // Fresh account, signed in — Back must leave the app rather
                    // than walk back into the questions.
                    onSignedIn = { switchTo(Routes.HOME) },
                    onSignIn = { switchTo(Routes.LOGIN) },
                    onExit = { if (!navController.popBackStack()) switchTo(Routes.LOGIN) },
                )
            }

            composable(Routes.LOGIN) {
                LoginScreen(
                    onSignedIn = { switchTo(Routes.HOME) },
                    onCreateAccount = { switchTo(Routes.QUESTIONNAIRE) },
                )
            }

            composable(Routes.HOME) {
                HomeScreen(
                    onOpenFaq = { navController.navigate(Routes.FAQ) },
                    onOpenDevices = { openTab(Tab.Devices) },
                    onOpenContact = ::openContact,
                    onOpenVolunteer = ::openVolunteer,
                    onFlow = { wizardOpen = it },
                )
            }

            composable(Routes.BLOCKING) { RecustomizeScreen(onOpenContact = ::openContact) }

            composable(Routes.SETUP) { SetupGuideScreen(onWizard = { wizardOpen = it }) }

            composable(Routes.SETTINGS) {
                SettingsScreen(
                    // After sign-out no screen behind this is valid, and Back must
                    // not walk into one.
                    onSignedOut = { switchTo(Routes.LOGIN) },
                    onOpenFaq = { navController.navigate(Routes.FAQ) },
                    onOpenAbout = { navController.navigate(Routes.ABOUT) },
                    onOpenContact = { openContact() },
                )
            }

            composable(Routes.FAQ) { FaqScreen(onBack = { navController.popBackStack() }) }
            composable(
                "${Routes.CONTACT}?draft={draft}",
                arguments = listOf(navArgument("draft") { nullable = true }),
            ) { ContactScreen(onBack = { navController.popBackStack() }, onVolunteer = { openVolunteer() }) }
            composable(
                "${Routes.VOLUNTEER}?way={way}",
                arguments = listOf(navArgument("way") { nullable = true }),
            ) { VolunteerScreen(onBack = { navController.popBackStack() }) }
            composable(Routes.PAUSE) {
                PauseScreen(
                    // By name: a second tap while it fades must not close what is under it.
                    onClose = { navController.popBackStack(Routes.PAUSE, inclusive = true) },
                    onContact = { openContact() },
                )
            }
            composable(Routes.ABOUT) { AboutScreen(onBack = { navController.popBackStack() }) }
        }

        // Out of the way while typing: on a short phone the keyboard already
        // takes half the screen.
        if (tab != null && !wizardOpen && !WindowInsets.isImeVisible) {
            BottomNav(current = tab, onSelect = ::openTab)
        }
    }
}
