package com.weqaya.protect.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import com.weqaya.protect.ui.settings.SettingsScreen

object Routes {
    const val LOGIN = "login"
    const val HOME = "home"
    const val SETTINGS = "settings"
    const val FAQ = "faq"
    const val ABOUT = "about"
}

/**
 * The whole app is five screens, and the happy path is two of them.
 *
 * The start destination is decided by [RootViewModel] from the persisted token
 * rather than by always landing on login and redirecting: a signed-in user
 * reopening the app must see their shield immediately, not a login screen that
 * flashes and vanishes.
 */
@Composable
fun WeqayaNavHost(
    navController: NavHostController = rememberNavController(),
    rootViewModel: RootViewModel = hiltViewModel(),
) {
    val signedIn by rootViewModel.signedIn.collectAsStateWithLifecycle()

    // Null = still reading DataStore. Render nothing rather than guess and
    // flash the wrong screen — it's a few milliseconds behind the splash.
    val start = when (signedIn) {
        null -> return
        true -> Routes.HOME
        false -> Routes.LOGIN
    }

    NavHost(navController = navController, startDestination = start) {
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
            )
        }

        composable(Routes.HOME) {
            HomeScreen(onOpenSettings = { navController.navigate(Routes.SETTINGS) })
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
            )
        }

        composable(Routes.FAQ) { FaqScreen(onBack = { navController.popBackStack() }) }
        composable(Routes.ABOUT) { AboutScreen(onBack = { navController.popBackStack() }) }
    }
}
