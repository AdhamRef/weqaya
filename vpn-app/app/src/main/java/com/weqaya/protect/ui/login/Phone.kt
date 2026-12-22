package com.weqaya.protect.ui.login

/*
  Phone-number model + helpers — a direct port of the website's `lib/phone.ts`,
  kept deliberately identical so the app and the site normalise a number the
  exact same way. If they ever drift, a person who set up protection on the web
  and then signs in on the app can land on a *different* account (the number
  normalises to a different string) and see none of their profiles. That was a
  real bug; this shared logic is what prevents it.

  Numbers are composed to a compact E.164 form ("+201012345678") before they
  leave the screen, so the server never has to guess how the user typed it.
*/

/** A dialling country. `code` (ISO alpha-2) is the stable key; `flag` is emoji. */
data class Country(
    val code: String,
    val name: String,
    val dial: String,
    val flag: String,
)

/**
 * The same curated list the website offers, in the same order — Egypt first,
 * because the audience is Egypt-first. Keep in sync with `lib/phone.ts`.
 */
val COUNTRIES: List<Country> = listOf(
    Country("EG", "مصر", "+20", "🇪🇬"),
    Country("SA", "السعودية", "+966", "🇸🇦"),
    Country("AE", "الإمارات", "+971", "🇦🇪"),
    Country("KW", "الكويت", "+965", "🇰🇼"),
    Country("QA", "قطر", "+974", "🇶🇦"),
    Country("BH", "البحرين", "+973", "🇧🇭"),
    Country("OM", "عُمان", "+968", "🇴🇲"),
    Country("JO", "الأردن", "+962", "🇯🇴"),
    Country("LB", "لبنان", "+961", "🇱🇧"),
    Country("IQ", "العراق", "+964", "🇮🇶"),
    Country("SD", "السودان", "+249", "🇸🇩"),
    Country("LY", "ليبيا", "+218", "🇱🇾"),
    Country("MA", "المغرب", "+212", "🇲🇦"),
    Country("DZ", "الجزائر", "+213", "🇩🇿"),
    Country("TN", "تونس", "+216", "🇹🇳"),
    Country("TR", "تركيا", "+90", "🇹🇷"),
    Country("GB", "بريطانيا", "+44", "🇬🇧"),
    Country("US", "أمريكا", "+1", "🇺🇸"),
)

/** Egypt — the default for every phone field. */
val DEFAULT_COUNTRY: Country = COUNTRIES[0]

/**
 * Keeps digits, as 0-9. An Arabic keyboard types ٠١٢, which count as digits here
 * but are thrown away by the server — a sign-up that then fails every time.
 */
fun digitsOnly(value: String): String =
    value.filter(Char::isDigit).map { Character.digit(it, 10).digitToChar() }.joinToString("")

/**
 * Compose an E.164 number from a country dial code + the national part the user
 * typed. Leading zeros on the national part (Egyptian "01…") are dropped, and an
 * empty national part yields "" — never a bare country code.
 */
fun toE164(dial: String, national: String): String {
    val n = digitsOnly(national).trimStart('0')
    if (n.isEmpty()) return ""
    return "+" + digitsOnly(dial) + n
}

/**
 * Split a stored/typed number back into { country, national } for editing —
 * longest dial code first so "+971…" isn't mistaken for "+9…". Falls back to the
 * default country for a bare local number.
 */
fun parsePhone(full: String?): Pair<Country, String> {
    val s = (full ?: "").trim()
    if (s.startsWith("+")) {
        val digits = digitsOnly(s)
        val match = COUNTRIES
            .sortedByDescending { it.dial.length }
            .firstOrNull { digits.startsWith(digitsOnly(it.dial)) }
        if (match != null) {
            return match to digits.substring(digitsOnly(match.dial).length)
        }
    }
    return DEFAULT_COUNTRY to digitsOnly(s).trimStart('0')
}
