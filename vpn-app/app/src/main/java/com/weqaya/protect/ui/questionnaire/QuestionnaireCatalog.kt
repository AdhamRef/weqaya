package com.weqaya.protect.ui.questionnaire

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.filled.Message
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.BugReport
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Casino
import androidx.compose.material.icons.filled.Castle
import androidx.compose.material.icons.filled.ChildCare
import androidx.compose.material.icons.filled.Dangerous
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Extension
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.Gif
import androidx.compose.material.icons.filled.GppBad
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Groups2
import androidx.compose.material.icons.filled.Headphones
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Interests
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Movie
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.OndemandVideo
import androidx.compose.material.icons.filled.Payments
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material.icons.filled.PlayCircle
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.QuestionAnswer
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.SmartDisplay
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.Tag
import androidx.compose.material.icons.filled.Theaters
import androidx.compose.material.icons.filled.ThumbUp
import androidx.compose.material.icons.filled.Toys
import androidx.compose.material.icons.filled.Tv
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material.icons.filled.VideogameAsset
import androidx.compose.material.icons.filled.VolunteerActivism
import androidx.compose.material.icons.filled.Web
import androidx.compose.material.icons.filled.Whatshot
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
    QOption("self", "نفسي", "أريد أن أحمي نفسي بصدق", Icons.Filled.Person),
    QOption("child", "طفل", "طفل صغير في المنزل", Icons.Filled.ChildCare),
    QOption("teen", "مراهق", "ابن أو ابنة في سن المراهقة", Icons.Filled.School),
    QOption("family", "عائلتي بالكامل", "كل من في المنزل", Icons.Filled.Groups),
    QOption("someone_else", "لشخص آخر", "أجهّز الحماية لشخص أعرفه", Icons.Filled.PersonAdd, separated = true),
    QOption("another_family", "لعائلة أخرى", "أحمي عائلة قريب أو صديق", Icons.Filled.VolunteerActivism),
)

/** Arabic display names, used by the "we picked this for you" notice. */
val AUDIENCE_LABELS: Map<String, String> = mapOf(
    "self" to "نفسي",
    "child" to "طفل",
    "teen" to "مراهق",
    "family" to "عائلتي بالكامل",
    "organization" to "مؤسسة أو جهة عمل",
    "someone_else" to "شخص آخر",
    "another_family" to "عائلة أخرى",
)

/** Q2 — what to block (multi, at least one). Pornography is always on. */
val BLOCK_OPTIONS: List<QOption> = listOf(
    QOption("pornography", "المحتوى الإباحي", "المواقع والصور الإباحية", Icons.Filled.GppBad),
    QOption("malware", "البرمجيات الخبيثة", "الفيروسات والتصيّد الاحتيالي", Icons.Filled.BugReport),
    QOption("violence", "العنف والمحتوى الصادم", "مشاهد قاسية أو مؤذية", Icons.Filled.Dangerous),
    QOption("gambling", "المقامرة والرهان", "مواقع الميسر والرهانات", Icons.Filled.Casino),
    QOption("dating", "مواقع المواعدة", "تطبيقات ومواقع التعارف", Icons.Filled.Favorite),
    QOption("social", "التواصل الاجتماعي", "مثل فيسبوك وإنستغرام", Icons.AutoMirrored.Filled.Chat),
    QOption("gaming", "الألعاب", "منصات ومواقع الألعاب", Icons.Filled.SportsEsports),
    QOption("streaming", "منصات البث", "مثل يوتيوب ونتفليكس", Icons.Filled.Movie),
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
    QApp("facebook", "Facebook", Icons.Filled.ThumbUp, popular = true),
    QApp("whatsapp", "WhatsApp", Icons.AutoMirrored.Filled.Chat, popular = true),
    QApp("messenger", "Messenger", Icons.AutoMirrored.Filled.Message, popular = true),
    QApp("instagram", "Instagram", Icons.Filled.PhotoCamera, popular = true),
    QApp("tiktok", "TikTok", Icons.Filled.MusicNote, popular = true),
    QApp("youtube", "YouTube", Icons.Filled.PlayCircle, popular = true),
    QApp("twitter", "X (Twitter)", Icons.Filled.Tag, popular = true),
    QApp("snapchat", "Snapchat", Icons.Filled.Whatshot, popular = true),
    QApp("telegram", "Telegram", Icons.AutoMirrored.Filled.Send, popular = true),
    QApp("discord", "Discord", Icons.Filled.Mic, popular = true),
    QApp("reddit", "Reddit", Icons.Filled.Newspaper, popular = true),
    QApp("pinterest", "Pinterest", Icons.Filled.Interests, popular = true),
    QApp("tinder", "Tinder", Icons.Filled.Favorite, popular = true),
    QApp("netflix", "Netflix", Icons.Filled.Theaters, popular = true),
    QApp("primevideo", "Prime Video", Icons.Filled.OndemandVideo, popular = true),
    QApp("spotify", "Spotify", Icons.Filled.Headphones, popular = true),
    QApp("chatgpt", "ChatGPT", Icons.Filled.SmartToy, popular = true),
    QApp("zoom", "Zoom", Icons.Filled.Videocam, popular = true),
    QApp("amazon", "Amazon", Icons.Filled.ShoppingBag, popular = true),
    QApp("skype", "Skype", Icons.Filled.Call, popular = true),
    QApp("fortnite", "Fortnite", Icons.Filled.SportsEsports, popular = true),
    QApp("roblox", "Roblox", Icons.Filled.Toys, popular = true),
    QApp("minecraft", "Minecraft", Icons.Filled.Extension, popular = true),
    QApp("playstation-network", "PlayStation Network", Icons.Filled.VideogameAsset, popular = true),
    QApp("xboxlive", "Xbox Live", Icons.Filled.SportsEsports, popular = true),
    QApp("steam", "Steam", Icons.Filled.Storefront, popular = true),
    QApp("twitch", "Twitch", Icons.Filled.LiveTv, popular = true),
    // ── The rest (shown via "show more") ──────────────
    QApp("leagueoflegends", "League of Legends", Icons.Filled.EmojiEvents),
    QApp("blizzard", "Blizzard", Icons.Filled.AutoAwesome),
    QApp("signal", "Signal", Icons.Filled.QuestionAnswer),
    QApp("google-chat", "Google Chat", Icons.Filled.Forum),
    QApp("vk", "VK", Icons.Filled.Public),
    QApp("tumblr", "Tumblr", Icons.Filled.Web),
    QApp("9gag", "9GAG", Icons.Filled.Gif),
    QApp("imgur", "Imgur", Icons.Filled.Image),
    QApp("bereal", "BeReal", Icons.Filled.CameraAlt),
    QApp("mastodon", "Mastodon", Icons.Filled.Groups2),
    QApp("dailymotion", "Dailymotion", Icons.Filled.VideoLibrary),
    QApp("vimeo", "Vimeo", Icons.Filled.SmartDisplay),
    QApp("disneyplus", "Disney+", Icons.Filled.Castle),
    QApp("hbomax", "HBO Max", Icons.Filled.Movie),
    QApp("hulu", "Hulu", Icons.Filled.Tv),
    QApp("ebay", "eBay", Icons.Filled.Payments),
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
    block = listOf("pornography", "malware", "violence", "gambling", "dating", "social"),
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
    block = listOf("pornography", "malware", "violence", "gambling", "dating"),
    apps = emptyList(),
    safeSearch = true,
    blockBypass = true,
)

/** Whole home — a protective baseline that won't disrupt adults. */
val PRESET_FAMILY = ProtectionPreset(
    key = "family",
    block = listOf("pornography", "malware", "gambling", "violence", "dating"),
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
