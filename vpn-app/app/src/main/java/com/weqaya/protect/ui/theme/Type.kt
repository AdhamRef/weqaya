package com.weqaya.protect.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.weqaya.protect.R

/**
 * Almarai — the website's typeface, bundled rather than fetched.
 *
 * Bundled because a downloadable font needs Play Services, and a meaningful
 * share of the phones this app targets are grey-market or Play-less. A fallback
 * to Roboto would render Arabic in a face that looks nothing like the site,
 * which is exactly the moment a non-technical parent wonders whether they
 * installed the real thing.
 */
val Almarai = FontFamily(
    Font(R.font.almarai_light, FontWeight.Light),
    Font(R.font.almarai_regular, FontWeight.Normal),
    Font(R.font.almarai_bold, FontWeight.Bold),
    Font(R.font.almarai_extrabold, FontWeight.ExtraBold),
)

/**
 * Arabic script sits taller than Latin and its diacritics collide at Latin line
 * heights, so every style here runs a looser leading than the Material default.
 * This mirrors the site's `leading-7` / `leading-8` choices.
 */
val WeqayaTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 32.sp,
        lineHeight = 44.sp,
    ),
    headlineMedium = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 26.sp,
        lineHeight = 38.sp,
    ),
    headlineSmall = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 21.sp,
        lineHeight = 32.sp,
    ),
    titleLarge = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
        lineHeight = 28.sp,
    ),
    titleMedium = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.Bold,
        fontSize = 16.sp,
        lineHeight = 26.sp,
    ),
    bodyLarge = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.Normal,
        fontSize = 16.sp,
        lineHeight = 28.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 26.sp,
    ),
    bodySmall = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 22.sp,
    ),
    labelLarge = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.Bold,
        fontSize = 16.sp,
        lineHeight = 24.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = Almarai,
        fontWeight = FontWeight.Bold,
        fontSize = 13.sp,
        lineHeight = 20.sp,
    ),
)
