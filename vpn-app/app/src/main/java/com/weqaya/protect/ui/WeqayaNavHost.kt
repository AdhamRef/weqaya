package com.weqaya.protect.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.weqaya.protect.ui.home.HomeScreen
import com.weqaya.protect.ui.info.AboutScreen
import com.weqaya.protect.ui.info.FaqScreen
import com.weqaya.protect.ui.login.LoginScreen
import com.weqaya.protect.ui.onboarding.OnboardingScreen
import com.weqaya.protect.ui.questionnaire.QuestionnaireScreen
import com.weqaya.protect.ui.recustomize.RecustomizeScreen
import com.weqaya.protect.ui.settings.SettingsScreen
import com.weqaya.protect.ui.setup.SetupGuideScreen

object Routes {
    const val ONBOARDING = "onboarding"
    const val QUESTIONNAIRE = "questionnaire"
    const val LOGIN = "login"
    const val HOME = "home"
    const val SETTINGS = "settings"
    const val FAQ = "faq"
    const val ABOUT = "about"
    const val RECUSTOMIZE = "recustomize"
    const val SETUP = "setup"
}

private fun routeFor(dest: StartDest): String = when (dest) {
    StartDest.ONBOARDING -> Routes.ONBOARDING
    StartDest.LOGIN -> Routes.LOGIN
    StartDest.HOME -> Routes.HOME
}

/**
 * The app is six screens, and the happy path is two of them.
 *
 * The start destination is decided by [RootViewModel] from persisted state
 * rather than by always landing somewhere and redirecting: a signed-in user
 * must see their shield immediately, and a returning-but-signed-out user must
 * not be re-shown the "are you new?" welcome.
 */
@Composable
fun WeqayaNavHost(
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

    /**
     * Flip between sign-in and sign-up.
     *
     * These two are alternatives, not steps: whichever you're on, the other
     * replaces it outright. Nothing before sign-in is worth returning to, so the
     * stack is cleared — bounce between them ten times and Back still exits the
     * app rather than replaying the trail.
     */
    fun switchTo(route: String) {
        navController.navigate(route) {
            popUpTo(0) { inclusive = true }
            launchSingleTop = true
        }
    }

    NavHost(navController = navController, startDestination = startRoute) {
        composable(Routes.ONBOARDING) {
            OnboardingScreen(
                // Either answer drops the welcome from the back stack, so Back
                // from login or sign-up leaves the app instead of returning to a
                // question the user has already answered.
                onHaveAccount = {
                    navController.navigate(Routes.LOGIN) {
                        popUpTo(Routes.ONBOARDING) { inclusive = true }
                    }
                },
                onNewUser = {
                    navController.navigate(Routes.QUESTIONNAIRE) {
                        popUpTo(Routes.ONBOARDING) { inclusive = true }
                    }
                },
            )
        }

        composable(Routes.QUESTIONNAIRE) {
            QuestionnaireScreen(
                onSignedIn = {
                    navController.navigate(Routes.HOME) {
                        // Fresh account, signed in — clear the whole setup stack so
                        // Back leaves the app rather than walking back into the quiz.
                        popUpTo(0) { inclusive = true }
                    }
                },
                onSignIn = { switchTo(Routes.LOGIN) },
                onExit = { if (!navController.popBackStack()) switchTo(Routes.LOGIN) },
            )
        }

        composable(Routes.LOGIN) {
            LoginScreen(
                onSignedIn = {
                    navController.navigate(Routes.HOME) {
                        // Drop login from the back stack: pressing back from a
                        // protected home screen must leave the app, not return
                        // to a login form for an account already signed in.
                        popUpTo(Routes.LOGIN) { inclusive = true }
                    }
                },
                onCreateAccount = { switchTo(Routes.QUESTIONNAIRE) },
            )
        }

        composable(Routes.HOME) {
            HomeScreen(
                onOpenSettings = { navController.navigate(Routes.SETTINGS) },
                onOpenFaq = { navController.navigate(Routes.FAQ) },
                onRecustomize = { id -> navController.navigate("${Routes.RECUSTOMIZE}/$id") },
                onOpenSetup = { navController.navigate(Routes.SETUP) },
            )
        }

        composable("${Routes.RECUSTOMIZE}/{id}") { backStackEntry ->
            RecustomizeScreen(
                profileId = backStackEntry.arguments?.getString("id").orEmpty(),
                onBack = { navController.popBackStack() },
            )
        }

        composable(Routes.SETTINGS) {
            SettingsScreen(
                onBack = { navController.popBackStack() },
                onSignedOut = {
                    navController.navigate(Routes.LOGIN) {
                        // Clear everything: after sign-out no screen behind this
                        // is valid, and back must not walk into one.
                        popUpTo(0) { inclusive = true }
                    }
                },
                onOpenFaq = { navController.navigate(Routes.FAQ) },
                onOpenAbout = { navController.navigate(Routes.ABOUT) },
                onOpenSetup = { navController.navigate(Routes.SETUP) },
            )
        }

        composable(Routes.SETUP) { SetupGuideScreen(onBack = { navController.popBackStack() }) }

        composable(Routes.FAQ) { FaqScreen(onBack = { navController.popBackStack() }) }
        composable(Routes.ABOUT) { AboutScreen(onBack = { navController.popBackStack() }) }
    }
}
