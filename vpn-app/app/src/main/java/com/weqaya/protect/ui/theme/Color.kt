package com.weqaya.protect.ui.theme

import androidx.compose.ui.graphics.Color

/*
  Weqaya's palette, lifted from the website's design tokens (app/globals.css) so
  the app and the site are visibly the same product. Names and ramp positions
  match the CSS variables exactly — when a token changes there, change it here.
*/

/** --color-brand-500 #2e5077 — the core brand navy. */
val Brand50 = Color(0xFFEEF3F9)
val Brand100 = Color(0xFFD6E2F0)
val Brand200 = Color(0xFFADC4E0)
val Brand300 = Color(0xFF7F9FCA)
val Brand400 = Color(0xFF567AAE)
val Brand500 = Color(0xFF2E5077)
val Brand600 = Color(0xFF294767)
val Brand700 = Color(0xFF223A54)
val Brand800 = Color(0xFF1B2E42)
val Brand900 = Color(0xFF142232)

/** --color-teal-400 #4ca0a8 — the brand teal. */
val Teal50 = Color(0xFFEEF8F8)
val Teal100 = Color(0xFFD5EDEE)
val Teal200 = Color(0xFFAADCDE)
val Teal300 = Color(0xFF7CC5C9)
val Teal400 = Color(0xFF4CA0A8)
val Teal500 = Color(0xFF3C8990)
val Teal600 = Color(0xFF326F76)
val Teal700 = Color(0xFF28595F)

/** --color-mint-300 #76d1bb — the brand mint, and the colour of "protected". */
val Mint50 = Color(0xFFEDFBF6)
val Mint100 = Color(0xFFD2F5E9)
val Mint200 = Color(0xFFA7EAD5)
val Mint300 = Color(0xFF76D1BB)
val Mint400 = Color(0xFF4BC3A4)
val Mint500 = Color(0xFF2BA98A)
val Mint600 = Color(0xFF1F8870)
/** Mint dark enough for small text on white (5.6:1). App-only. */
val Mint700 = Color(0xFF17705C)

/** --color-ink-* — text and muted surfaces. */
val Ink50 = Color(0xFFF6F8FB)
val Ink100 = Color(0xFFEEF2F7)
val Ink200 = Color(0xFFE0E7F0)
val Ink300 = Color(0xFFC6D2E0)
val Ink400 = Color(0xFF7C8CA6)
val Ink500 = Color(0xFF667793)
val Ink600 = Color(0xFF4A5A73)
val Ink700 = Color(0xFF37455B)
val Ink800 = Color(0xFF26313F)

/**
 * Attention red: a failure, a warning, or something that can't be undone.
 * Protection being off is usually the user's own choice, so it is never red.
 */
val Alert500 = Color(0xFFD9534F)
val Alert50 = Color(0xFFFDF0EF)
/** Red dark enough for text on [Alert50] and white. */
val Alert700 = Color(0xFFB23A36)

/**
 * Lantern gold — the app's one warm colour. It means "this is your next step"
 * and nothing else, so it's always worth looking at.
 */
val Gold50 = Color(0xFFFEF7E8)
val Gold200 = Color(0xFFFADFA6)
val Gold400 = Color(0xFFF2B65A)
val Gold800 = Color(0xFF7A4E0B)

/** The page behind the white cards. */
val Canvas = Color(0xFFF3F6FA)

val Surface = Color(0xFFFFFFFF)
val SurfaceMuted = Ink50
