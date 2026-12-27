package com.weqaya.protect.ui.questionnaire

import com.weqaya.protect.R
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.rounded.BugReport
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.GppBad
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.ui.graphics.vector.ImageVector

/*
  The new-user questionnaire — the exact assessment the website asks
  (lib/questionnaire.ts + components/questionnaire/questionnaire.tsx), with the
  same Arabic copy, the same answer values and the same icons (the lucide icons
  of the web, mapped one-for-one onto their Material equivalents here).

  The server maps these values onto a NextDNS profile, so they must match the
  website's exactly — never rename a `value` or an app `id`.
*/

data class QOption(
    val value: String,
    val label: String,
    val description: String,
    val icon: ImageVector,
)

/** Q1 — who you're protecting (single choice). */
val AUDIENCE_OPTIONS: List<QOption> = listOf(
    QOption("self", "أنا", "هذا موبايلي، وأحمي نفسي", Icons.Rounded.Person),
    QOption("child", "طفل", "طفل صغير من أولادي", Icons.Rounded.ChildCare),
    QOption("teen", "مراهق", "ابن أو ابنة في سن المراهقة", Icons.Rounded.School),
    QOption("family", "عائلتي بالكامل", "موبايل مشترك في البيت", Icons.Rounded.Groups),
)

/*
  The website also offers "violence", but nothing on a phone enforces it: there is
  no such filter category, and the router resolver that covers it isn't part of
  this app. Offering it would be a promise we don't keep.
*/

/** Q2 — what to block (multi, at least one). Pornography is always on. */
val BLOCK_OPTIONS: List<QOption> = listOf(
    QOption("pornography", "المحتوى الإباحي", "المواقع الإباحية", Icons.Rounded.GppBad),
    QOption("malware", "البرمجيات الخبيثة", "الفيروسات والتصيّد الاحتيالي", Icons.Rounded.BugReport),
    QOption("gambling", "المقامرة والرهان", "مواقع الميسر والرهانات", Icons.Rounded.Casino),
    QOption("dating", "مواقع المواعدة", "تطبيقات ومواقع التعارف", Icons.Rounded.Favorite),
    QOption("social", "التواصل الاجتماعي", "مثل فيسبوك وإنستغرام", Icons.AutoMirrored.Rounded.Chat),
    QOption("gaming", "الألعاب", "منصات ومواقع الألعاب", Icons.Rounded.SportsEsports),
    QOption("streaming", "منصات البث", "مثل يوتيوب ونتفليكس", Icons.Rounded.Movie),
)

/** The one block category that is always on and can't be turned off. */
const val LOCKED_BLOCK = "pornography"

/**
 * The device this protection is for.
 *
 * The website asks — it sets up protection on machines you're not holding. The
 * app never needs to: it protects the phone it's installed on, so asking would
 * be a step whose answer we already know. The website's other device options,
 * its interface-language question and its Windows-version question all exist to
 * tailor a *setup guide*; the app performs the setup itself and shows no guide.
 */
val THIS_DEVICE = listOf("android")

/* ── The apps step ─────────────────────────────────────────────────── */

/**
 * A blockable app/service. `id` is the exact NextDNS parental-control service id
 * (mirrors lib/nextdns.ts) — sent verbatim to the API, so never rename one.
 * `popular` apps show first; the rest sit behind a "show more" toggle.
 */
data class QApp(
    val id: String,
    val label: String,
    val popular: Boolean = false,
)

val QUESTIONNAIRE_APPS: List<QApp> = listOf(
    // ── Popular in Egypt ──────────────────────────────
    QApp("facebook", "Facebook", popular = true),
    QApp("whatsapp", "WhatsApp", popular = true),
    QApp("messenger", "Messenger", popular = true),
    QApp("instagram", "Instagram", popular = true),
    QApp("tiktok", "TikTok", popular = true),
    QApp("youtube", "YouTube", popular = true),
    QApp("twitter", "X (Twitter)", popular = true),
    QApp("snapchat", "Snapchat", popular = true),
    QApp("telegram", "Telegram", popular = true),
    QApp("discord", "Discord", popular = true),
    QApp("reddit", "Reddit", popular = true),
    QApp("pinterest", "Pinterest", popular = true),
    QApp("tinder", "Tinder", popular = true),
    QApp("netflix", "Netflix", popular = true),
    QApp("primevideo", "Prime Video", popular = true),
    QApp("spotify", "Spotify", popular = true),
    QApp("chatgpt", "ChatGPT", popular = true),
    QApp("zoom", "Zoom", popular = true),
    QApp("amazon", "Amazon", popular = true),
    QApp("skype", "Skype", popular = true),
    QApp("fortnite", "Fortnite", popular = true),
    QApp("roblox", "Roblox", popular = true),
    QApp("minecraft", "Minecraft", popular = true),
    QApp("playstation-network", "PlayStation Network", popular = true),
    QApp("xboxlive", "Xbox Live", popular = true),
    QApp("steam", "Steam", popular = true),
    QApp("twitch", "Twitch", popular = true),
    // ── The rest (shown via "show more") ──────────────
    QApp("leagueoflegends", "League of Legends"),
    QApp("blizzard", "Blizzard"),
    QApp("signal", "Signal"),
    QApp("google-chat", "Google Chat"),
    QApp("vk", "VK"),
    QApp("tumblr", "Tumblr"),
    QApp("9gag", "9GAG"),
    QApp("imgur", "Imgur"),
    QApp("bereal", "BeReal"),
    QApp("mastodon", "Mastodon"),
    QApp("dailymotion", "Dailymotion"),
    QApp("vimeo", "Vimeo"),
    QApp("disneyplus", "Disney+"),
    QApp("hbomax", "HBO Max"),
    QApp("hulu", "Hulu"),
    QApp("ebay", "eBay"),
)

/**
 * Always blocked, for everyone: they show porn, and few people in Egypt depend on
 * them. Telegram and the like stay a choice, because people need them. Mirrors
 * ALWAYS_BLOCKED_APPS in lib/nextdns.ts, which is what enforces it.
 */
val ALWAYS_BLOCKED_APPS = setOf("twitter", "reddit", "tumblr", "imgur", "9gag", "vk", "mastodon", "tinder")

/** The apps a person can choose about. */
val CHOOSABLE_APPS = QUESTIONNAIRE_APPS.filter { it.id !in ALWAYS_BLOCKED_APPS }

/* ── The recommendation ────────────────────────────────────────────── */

/**
 * An age-based protection preset — the recommendation engine, identical to
 * lib/protection-presets.ts.
 *
 * The whole point for a non-technical parent: don't make them reason about
 * "categories" cold. We infer a safe starting configuration from WHO they're
 * protecting and pre-fill the choices — always editable afterwards. Some things
 * are on in EVERY preset because they're never a good idea for anyone we
 * protect: pornography, malware, dating, and bypass tools. The rest scales with
 * age.
 */
data class ProtectionPreset(
    val key: String,
    val block: List<String>,
    val apps: List<String>,
    val safeSearch: Boolean,
    val blockBypass: Boolean,
)

/** Under ~10 — the widest net, plus the apps most harmful for a young child. */
val PRESET_YOUNG_CHILD = ProtectionPreset(
    key = "young_child",
    block = listOf("pornography", "malware", "gambling", "dating", "social"),
    apps = listOf(
        "tiktok", "snapchat", "instagram", "discord", "reddit",
        "telegram", "twitter", "tinder", "9gag",
    ),
    safeSearch = true,
    blockBypass = true,
)

/** 10–17 — blocks the clearly harmful, leaves social/gaming to the parent. */
val PRESET_TEEN = ProtectionPreset(
    key = "teen",
    block = listOf("pornography", "malware", "gambling", "dating"),
    apps = emptyList(),
    safeSearch = true,
    blockBypass = true,
)

/** Whole home — a protective baseline that won't disrupt adults. */
val PRESET_FAMILY = ProtectionPreset(
    key = "family",
    block = listOf("pornography", "malware", "gambling", "dating"),
    apps = emptyList(),
    safeSearch = true,
    blockBypass = true,
)

/** Protecting oneself — a personal self-lockout against temptation. */
val PRESET_SELF = ProtectionPreset(
    key = "self",
    block = listOf("pornography", "malware", "gambling", "dating"),
    apps = emptyList(),
    safeSearch = true,
    blockBypass = true,
)

/**
 * The starting preset for an audience: safe, and editable. Anything unknown gets
 * the protective family baseline.
 */
fun presetForAudience(audience: String): ProtectionPreset = when (audience) {
    "child" -> PRESET_YOUNG_CHILD
    "teen" -> PRESET_TEEN
    "self" -> PRESET_SELF
    "family" -> PRESET_FAMILY
    else -> PRESET_FAMILY
}

/** Loosely validate + normalize a domain for the custom denylist. */
fun normalizeDomain(raw: String): String? {
    val host = raw.trim().lowercase()
        .replace(Regex("^https?://"), "")
        .replace(Regex("/.*$"), "")
        .replace(Regex("^\\*\\."), "")
    return if (Regex("^[a-z0-9.-]+\\.[a-z]{2,}$").matches(host)) host else null
}

/** Apps already blocked by a whole category, named on that category's own label. */
private val SOCIAL_APPS = setOf("facebook", "instagram", "tiktok", "twitter")
private val STREAMING_APPS = setOf("youtube", "netflix")

/** Takes either the questionnaire's block values or the profile's category ids. */
fun appsCoveredBy(categories: Collection<String>): Set<String> = buildSet {
    if ("social" in categories || "social-networks" in categories) addAll(SOCIAL_APPS)
    if ("streaming" in categories || "video-streaming" in categories) addAll(STREAMING_APPS)
    removeAll(ALWAYS_BLOCKED_APPS)
}

/** «كيف عرفت وقاية؟»: the same ids as the website's (lib/marketing.ts). */
val HEARD_FROM: List<Pair<String, Int>> = listOf(
    "friend" to R.string.q_heard_friend,
    "influencer" to R.string.q_heard_influencer,
    "facebook" to R.string.q_heard_facebook,
    "tiktok" to R.string.q_heard_tiktok,
    "youtube" to R.string.q_heard_youtube,
    "search" to R.string.q_heard_search,
    "community" to R.string.q_heard_community,
    "other" to R.string.q_heard_other,
)
