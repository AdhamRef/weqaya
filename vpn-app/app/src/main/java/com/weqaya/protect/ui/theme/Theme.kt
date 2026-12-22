package com.weqaya.protect.ui.theme

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.core.view.WindowCompat

/**
 * Weqaya's colours, mapped onto Material 3's slots.
 *
 * Light-only, deliberately: the site is a light product, and the mint
 * "protected" green loses its reassurance when it's darkened.
 */
private val WeqayaColors = lightColorScheme(
    primary = Brand500,
    onPrimary = Surface,
    primaryContainer = Brand50,
    onPrimaryContainer = Brand800,

    secondary = Teal600,
    onSecondary = Surface,
    secondaryContainer = Teal50,
    onSecondaryContainer = Teal600,

    // Mint is the colour of "you're protected" — the app's single most important
    // signal, so it gets the accent slot rather than being buried in a custom.
    tertiary = Mint400,
    onTertiary = Surface,
    tertiaryContainer = Mint50,
    onTertiaryContainer = Mint700,

    background = Canvas,
    onBackground = Ink800,
    surface = Surface,
    onSurface = Ink800,
    surfaceVariant = SurfaceMuted,
    onSurfaceVariant = Ink500,
    surfaceContainerLow = Surface,

    outline = Ink300,
    outlineVariant = Ink200,

    error = Alert700,
    onError = Surface,
    errorContainer = Alert50,
    onErrorContainer = Alert700,
)

@Composable
fun WeqayaTheme(content: @Composable () -> Unit) {
    // Arabic is the product's language, not a locale option, so the whole UI is
    // RTL unconditionally. Forcing it here (rather than relying on the device
    // locale) means the layout is identical for a user whose phone is in English
    // — which is common, and would otherwise mirror every screen.
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        MaterialTheme(
            colorScheme = WeqayaColors,
            typography = WeqayaTypography,
            content = content,
        )
    }
}

/**
 * Screens draw under the status bar, so its icons must contrast with whatever is
 * behind them: white over the navy hero, dark everywhere else. The system theme
 * is irrelevant — the app is always light.
 */
@Composable
fun StatusBarIcons(light: Boolean) {
    val activity = LocalContext.current as? Activity ?: return
    SideEffect {
        WindowCompat.getInsetsController(activity.window, activity.window.decorView)
            .isAppearanceLightStatusBars = !light
    }
}
