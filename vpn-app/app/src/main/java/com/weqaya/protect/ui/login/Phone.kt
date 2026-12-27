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
 * The same list the website offers, in the same order: Egypt first, because the
 * audience is Egypt-first, then every Arab country, then the rest. Keep in sync with `lib/phone.ts`.
 */
val COUNTRIES: List<Country> = listOf(
    Country("EG", "مصر", "+20", "🇪🇬"),
    Country("SA", "السعودية", "+966", "🇸🇦"),
    Country("AE", "الإمارات", "+971", "🇦🇪"),
    Country("KW", "الكويت", "+965", "🇰🇼"),
    Country("QA", "قطر", "+974", "🇶🇦"),
    Country("BH", "البحرين", "+973", "🇧🇭"),
    Country("OM", "عُمان", "+968", "🇴🇲"),
    Country("PS", "فلسطين", "+970", "🇵🇸"),
    Country("SY", "سوريا", "+963", "🇸🇾"),
    Country("JO", "الأردن", "+962", "🇯🇴"),
    Country("LB", "لبنان", "+961", "🇱🇧"),
    Country("IQ", "العراق", "+964", "🇮🇶"),
    Country("YE", "اليمن", "+967", "🇾🇪"),
    Country("SD", "السودان", "+249", "🇸🇩"),
    Country("LY", "ليبيا", "+218", "🇱🇾"),
    Country("TN", "تونس", "+216", "🇹🇳"),
    Country("DZ", "الجزائر", "+213", "🇩🇿"),
    Country("MA", "المغرب", "+212", "🇲🇦"),
    Country("MR", "موريتانيا", "+222", "🇲🇷"),
    Country("SO", "الصومال", "+252", "🇸🇴"),
    Country("DJ", "جيبوتي", "+253", "🇩🇯"),
    Country("KM", "جزر القمر", "+269", "🇰🇲"),
    Country("TR", "تركيا", "+90", "🇹🇷"),
    Country("MY", "ماليزيا", "+60", "🇲🇾"),
    Country("ID", "إندونيسيا", "+62", "🇮🇩"),
    Country("PK", "باكستان", "+92", "🇵🇰"),
    Country("IN", "الهند", "+91", "🇮🇳"),
    Country("BD", "بنغلاديش", "+880", "🇧🇩"),
    Country("AF", "أفغانستان", "+93", "🇦🇫"),
    Country("IR", "إيران", "+98", "🇮🇷"),
    Country("UZ", "أوزبكستان", "+998", "🇺🇿"),
    Country("AZ", "أذربيجان", "+994", "🇦🇿"),
    Country("BN", "بروناي", "+673", "🇧🇳"),
    Country("MV", "المالديف", "+960", "🇲🇻"),
    Country("SG", "سنغافورة", "+65", "🇸🇬"),
    Country("LK", "سريلانكا", "+94", "🇱🇰"),
    Country("NG", "نيجيريا", "+234", "🇳🇬"),
    Country("SN", "السنغال", "+221", "🇸🇳"),
    Country("ML", "مالي", "+223", "🇲🇱"),
    Country("NE", "النيجر", "+227", "🇳🇪"),
    Country("TD", "تشاد", "+235", "🇹🇩"),
    Country("GN", "غينيا", "+224", "🇬🇳"),
    Country("SS", "جنوب السودان", "+211", "🇸🇸"),
    Country("ER", "إريتريا", "+291", "🇪🇷"),
    Country("ET", "إثيوبيا", "+251", "🇪🇹"),
    Country("KE", "كينيا", "+254", "🇰🇪"),
    Country("TZ", "تنزانيا", "+255", "🇹🇿"),
    Country("UG", "أوغندا", "+256", "🇺🇬"),
    Country("GH", "غانا", "+233", "🇬🇭"),
    Country("ZA", "جنوب أفريقيا", "+27", "🇿🇦"),
    Country("BA", "البوسنة والهرسك", "+387", "🇧🇦"),
    Country("AL", "ألبانيا", "+355", "🇦🇱"),
    Country("XK", "كوسوفو", "+383", "🇽🇰"),
    Country("DE", "ألمانيا", "+49", "🇩🇪"),
    Country("FR", "فرنسا", "+33", "🇫🇷"),
    Country("GB", "بريطانيا", "+44", "🇬🇧"),
    Country("IT", "إيطاليا", "+39", "🇮🇹"),
    Country("ES", "إسبانيا", "+34", "🇪🇸"),
    Country("NL", "هولندا", "+31", "🇳🇱"),
    Country("BE", "بلجيكا", "+32", "🇧🇪"),
    Country("SE", "السويد", "+46", "🇸🇪"),
    Country("NO", "النرويج", "+47", "🇳🇴"),
    Country("DK", "الدنمارك", "+45", "🇩🇰"),
    Country("FI", "فنلندا", "+358", "🇫🇮"),
    Country("AT", "النمسا", "+43", "🇦🇹"),
    Country("CH", "سويسرا", "+41", "🇨🇭"),
    Country("IE", "أيرلندا", "+353", "🇮🇪"),
    Country("PT", "البرتغال", "+351", "🇵🇹"),
    Country("GR", "اليونان", "+30", "🇬🇷"),
    Country("CY", "قبرص", "+357", "🇨🇾"),
    Country("MT", "مالطا", "+356", "🇲🇹"),
    Country("PL", "بولندا", "+48", "🇵🇱"),
    Country("RO", "رومانيا", "+40", "🇷🇴"),
    Country("HU", "المجر", "+36", "🇭🇺"),
    Country("CZ", "التشيك", "+420", "🇨🇿"),
    Country("UA", "أوكرانيا", "+380", "🇺🇦"),
    Country("RU", "روسيا", "+7", "🇷🇺"),
    Country("US", "أمريكا", "+1", "🇺🇸"),
    Country("CA", "كندا", "+1", "🇨🇦"),
    Country("BR", "البرازيل", "+55", "🇧🇷"),
    Country("MX", "المكسيك", "+52", "🇲🇽"),
    Country("AR", "الأرجنتين", "+54", "🇦🇷"),
    Country("AU", "أستراليا", "+61", "🇦🇺"),
    Country("NZ", "نيوزيلندا", "+64", "🇳🇿"),
    Country("CN", "الصين", "+86", "🇨🇳"),
    Country("JP", "اليابان", "+81", "🇯🇵"),
    Country("KR", "كوريا الجنوبية", "+82", "🇰🇷"),
    Country("TH", "تايلاند", "+66", "🇹🇭"),
    Country("PH", "الفلبين", "+63", "🇵🇭"),
)

/** Egypt — the default for every phone field. */
val DEFAULT_COUNTRY: Country = COUNTRIES[0]

/** The countries whose name or code matches what was typed: any spelling of alef, taa and yaa, any digits. */
fun findCountries(query: String): List<Country> {
    val code = digitsOnly(query).trimStart('0')
    val name = plainName(query)
    return when {
        code.isNotEmpty() -> COUNTRIES.filter { it.dial.drop(1).startsWith(code) }
        name.isNotEmpty() -> COUNTRIES.filter { name in plainName(it.name) }
        else -> COUNTRIES
    }
}

private fun plainName(s: String): String = s
    .filterNot { it.isWhitespace() || it in '\u064B'..'\u0652' }
    .replace(Regex("[أإآ]"), "ا").replace('ة', 'ه').replace('ى', 'ي')
    .removePrefix("ال")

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
