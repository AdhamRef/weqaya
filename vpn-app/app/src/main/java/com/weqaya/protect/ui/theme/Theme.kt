package com.weqaya.protect.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.runtime.CompositionLocalProvider
import androidx.core.view.WindowCompat

/**
 * Weqaya's colours, mapped onto Material 3's slots.
 *
 * Light-only, deliberately. The site is a white product, the brand's calm comes
 * from a lot of white space, and a dark scheme would be a second visual identity
 * to keep honest — including for the mint "protected" green, whose reassurance
 * doesn't survive being darkened. `isSystemInDarkTheme` is read below only to
 * keep the status-bar icons correct.
 */
private val WeqayaColors = lightColorScheme(
    primary = Brand500,
    onPrimary = Surface,
    primaryContainer = Brand50,
    onPrimaryContainer = Brand800,

    secondary = Teal400,
    onSecondary = Surface,
    secondaryContainer = Teal50,
    onSecondaryContainer = Teal600,

    // Mint is the colour of "you're protected" — the app's single most important
    // signal, so it gets the accent slot rather than being buried in a custom.
    tertiary = Mint400,
    onTertiary = Surface,
    tertiaryContainer = Mint50,
    onTertiaryContainer = Mint600,

    background = Surface,
    onBackground = Ink800,
    surface = Surface,
    onSurface = Ink800,
    surfaceVariant = SurfaceMuted,
    onSurfaceVariant = Ink500,

    outline = Ink300,
    outlineVariant = Ink200,

    error = Alert500,
    onError = Surface,
    errorContainer = Alert50,
    onErrorContainer = Alert500,
)

@Composable
fun WeqayaTheme(content: @Composable () -> Unit) {
    val view = LocalContext.current as? Activity
    val darkIcons = !isSystemInDarkTheme()

    SideEffect {
        view?.window?.let { window ->
            // The scheme is always light, so status-bar icons must always be
            // dark — regardless of the system theme, which would otherwise make
            // them white-on-white.
            WindowCompat.getInsetsController(window, window.decorView)
                .isAppearanceLightStatusBars = true
        }
    }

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
