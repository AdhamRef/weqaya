package com.weqaya.protect.ui.questionnaire

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.automirrored.rounded.Message
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.BugReport
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.Casino
import androidx.compose.material.icons.rounded.Castle
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Extension
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Forum
import androidx.compose.material.icons.rounded.Gif
import androidx.compose.material.icons.rounded.GppBad
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Groups2
import androidx.compose.material.icons.rounded.Headphones
import androidx.compose.material.icons.rounded.Image
import androidx.compose.material.icons.rounded.Interests
import androidx.compose.material.icons.rounded.LiveTv
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.MusicNote
import androidx.compose.material.icons.rounded.Newspaper
import androidx.compose.material.icons.rounded.OndemandVideo
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.QuestionAnswer
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.ShoppingBag
import androidx.compose.material.icons.rounded.SmartDisplay
import androidx.compose.material.icons.rounded.SmartToy
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.Storefront
import androidx.compose.material.icons.rounded.Tag
import androidx.compose.material.icons.rounded.Theaters
import androidx.compose.material.icons.rounded.ThumbUp
import androidx.compose.material.icons.rounded.Toys
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.Videocam
import androidx.compose.material.icons.rounded.VideoLibrary
import androidx.compose.material.icons.rounded.VideogameAsset
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material.icons.rounded.Web
import androidx.compose.material.icons.rounded.Whatshot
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
    /** Renders a divider before this option, splitting it into a second group. */
    val separated: Boolean = false,
)

/** Q1 — who you're protecting (single choice). */
val AUDIENCE_OPTIONS: List<QOption> = listOf(
    QOption("self", "أنا", "هذا موبايلي، وأحمي نفسي", Icons.Rounded.Person),
    QOption("child", "طفل", "طفل صغير من أولادي", Icons.Rounded.ChildCare),
    QOption("teen", "مراهق", "ابن أو ابنة في سن المراهقة", Icons.Rounded.School),
    QOption("family", "عائلتي بالكامل", "موبايل مشترك في البيت", Icons.Rounded.Groups),
    QOption("someone_else", "شخص آخر", "أجهّز موبايل شخص أعرفه", Icons.Rounded.PersonAdd, separated = true),
    QOption("another_family", "عائلة أخرى", "موبايل عائلة قريب أو صديق", Icons.Rounded.VolunteerActivism),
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
    val icon: ImageVector,
    val popular: Boolean = false,
)

val QUESTIONNAIRE_APPS: List<QApp> = listOf(
    // ── Popular in Egypt ──────────────────────────────
    QApp("facebook", "Facebook", Icons.Rounded.ThumbUp, popular = true),
    QApp("whatsapp", "WhatsApp", Icons.AutoMirrored.Rounded.Chat, popular = true),
    QApp("messenger", "Messenger", Icons.AutoMirrored.Rounded.Message, popular = true),
    QApp("instagram", "Instagram", Icons.Rounded.PhotoCamera, popular = true),
    QApp("tiktok", "TikTok", Icons.Rounded.MusicNote, popular = true),
    QApp("youtube", "YouTube", Icons.Rounded.PlayCircle, popular = true),
    QApp("twitter", "X (Twitter)", Icons.Rounded.Tag, popular = true),
    QApp("snapchat", "Snapchat", Icons.Rounded.Whatshot, popular = true),
    QApp("telegram", "Telegram", Icons.AutoMirrored.Rounded.Send, popular = true),
    QApp("discord", "Discord", Icons.Rounded.Mic, popular = true),
    QApp("reddit", "Reddit", Icons.Rounded.Newspaper, popular = true),
    QApp("pinterest", "Pinterest", Icons.Rounded.Interests, popular = true),
    QApp("tinder", "Tinder", Icons.Rounded.Favorite, popular = true),
    QApp("netflix", "Netflix", Icons.Rounded.Theaters, popular = true),
    QApp("primevideo", "Prime Video", Icons.Rounded.OndemandVideo, popular = true),
    QApp("spotify", "Spotify", Icons.Rounded.Headphones, popular = true),
    QApp("chatgpt", "ChatGPT", Icons.Rounded.SmartToy, popular = true),
    QApp("zoom", "Zoom", Icons.Rounded.Videocam, popular = true),
    QApp("amazon", "Amazon", Icons.Rounded.ShoppingBag, popular = true),
    QApp("skype", "Skype", Icons.Rounded.Call, popular = true),
    QApp("fortnite", "Fortnite", Icons.Rounded.SportsEsports, popular = true),
    QApp("roblox", "Roblox", Icons.Rounded.Toys, popular = true),
    QApp("minecraft", "Minecraft", Icons.Rounded.Extension, popular = true),
    QApp("playstation-network", "PlayStation Network", Icons.Rounded.VideogameAsset, popular = true),
    QApp("xboxlive", "Xbox Live", Icons.Rounded.SportsEsports, popular = true),
    QApp("steam", "Steam", Icons.Rounded.Storefront, popular = true),
    QApp("twitch", "Twitch", Icons.Rounded.LiveTv, popular = true),
    // ── The rest (shown via "show more") ──────────────
    QApp("leagueoflegends", "League of Legends", Icons.Rounded.EmojiEvents),
    QApp("blizzard", "Blizzard", Icons.Rounded.AutoAwesome),
    QApp("signal", "Signal", Icons.Rounded.QuestionAnswer),
    QApp("google-chat", "Google Chat", Icons.Rounded.Forum),
    QApp("vk", "VK", Icons.Rounded.Public),
    QApp("tumblr", "Tumblr", Icons.Rounded.Web),
    QApp("9gag", "9GAG", Icons.Rounded.Gif),
    QApp("imgur", "Imgur", Icons.Rounded.Image),
    QApp("bereal", "BeReal", Icons.Rounded.CameraAlt),
    QApp("mastodon", "Mastodon", Icons.Rounded.Groups2),
    QApp("dailymotion", "Dailymotion", Icons.Rounded.VideoLibrary),
    QApp("vimeo", "Vimeo", Icons.Rounded.SmartDisplay),
    QApp("disneyplus", "Disney+", Icons.Rounded.Castle),
    QApp("hbomax", "HBO Max", Icons.Rounded.Movie),
    QApp("hulu", "Hulu", Icons.Rounded.Tv),
    QApp("ebay", "eBay", Icons.Rounded.Payments),
)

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
 * The starting preset for an audience. Where the audience encodes age we use it;
 * for "someone else / another family" (age unknown) we default to the protective
 * family baseline — safe, and editable.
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
}
