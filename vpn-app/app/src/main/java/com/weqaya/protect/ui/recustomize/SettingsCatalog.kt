package com.weqaya.protect.ui.recustomize

/*
  The full catalog the in-app protection editor renders — every section the
  website's editor (components/dashboard/profile-settings.tsx) exposes, with the
  same Arabic labels and the same NextDNS ids, so the app and site are identical.
*/

data class SettingOption(
    val id: String,
    val label: String,
    val description: String? = null,
    val recommended: Boolean = false,
    val advanced: Boolean = false,
    val popular: Boolean = false,
)

/** Parental-control content categories. */
val CATEGORIES: List<SettingOption> = listOf(
    SettingOption("porn", "المحتوى الإباحي", "المواقع الإباحية والمحتوى غير اللائق."),
    SettingOption("gambling", "المقامرة والرهان", "الكازينوهات ومواقع الرهان والقمار."),
    SettingOption("dating", "مواقع المواعدة", "تطبيقات ومواقع التعارف والمواعدة."),
    SettingOption("piracy", "القرصنة والتحميل غير القانوني", "مواقع تحميل الأفلام والبرامج المقرصنة."),
    SettingOption("social-networks", "شبكات التواصل", "فيسبوك وإنستغرام وتيك توك وإكس وغيرها."),
    SettingOption("gaming", "الألعاب", "مواقع ومنصات الألعاب الإلكترونية."),
    SettingOption("video-streaming", "منصات البث والفيديو", "يوتيوب ونتفليكس ومنصات مشاهدة الفيديو."),
)

/** Individual apps NextDNS can block by service id. `popular` ones show first. */
val APP_SERVICES: List<SettingOption> = listOf(
    SettingOption("facebook", "Facebook", popular = true),
    SettingOption("whatsapp", "WhatsApp", popular = true),
    SettingOption("messenger", "Messenger", popular = true),
    SettingOption("instagram", "Instagram", popular = true),
    SettingOption("tiktok", "TikTok", popular = true),
    SettingOption("youtube", "YouTube", popular = true),
    SettingOption("twitter", "X (Twitter)", popular = true),
    SettingOption("snapchat", "Snapchat", popular = true),
    SettingOption("telegram", "Telegram", popular = true),
    SettingOption("discord", "Discord", popular = true),
    SettingOption("reddit", "Reddit", popular = true),
    SettingOption("pinterest", "Pinterest", popular = true),
    SettingOption("tinder", "Tinder", popular = true),
    SettingOption("netflix", "Netflix", popular = true),
    SettingOption("primevideo", "Prime Video", popular = true),
    SettingOption("spotify", "Spotify", popular = true),
    SettingOption("chatgpt", "ChatGPT", popular = true),
    SettingOption("zoom", "Zoom", popular = true),
    SettingOption("amazon", "Amazon", popular = true),
    SettingOption("skype", "Skype", popular = true),
    SettingOption("fortnite", "Fortnite", popular = true),
    SettingOption("roblox", "Roblox", popular = true),
    SettingOption("minecraft", "Minecraft", popular = true),
    SettingOption("playstation-network", "PlayStation Network", popular = true),
    SettingOption("xboxlive", "Xbox Live", popular = true),
    SettingOption("steam", "Steam", popular = true),
    SettingOption("twitch", "Twitch", popular = true),
    SettingOption("leagueoflegends", "League of Legends"),
    SettingOption("blizzard", "Blizzard"),
    SettingOption("signal", "Signal"),
    SettingOption("google-chat", "Google Chat"),
    SettingOption("vk", "VK"),
    SettingOption("tumblr", "Tumblr"),
    SettingOption("9gag", "9GAG"),
    SettingOption("imgur", "Imgur"),
    SettingOption("bereal", "BeReal"),
    SettingOption("mastodon", "Mastodon"),
    SettingOption("dailymotion", "Dailymotion"),
    SettingOption("vimeo", "Vimeo"),
    SettingOption("disneyplus", "Disney+"),
    SettingOption("hbomax", "HBO Max"),
    SettingOption("hulu", "Hulu"),
    SettingOption("ebay", "eBay"),
)

/** The three parental "control" booleans. Safe search and bypass hardening are
 * locked on (see [LOCKED_CONTROLS]); YouTube restricted mode is the parent's call. */
data class ControlOption(val key: String, val label: String, val description: String)

val CONTROLS: List<ControlOption> = listOf(
    ControlOption("safeSearch", "تفعيل البحث الآمن", "يخفي النتائج غير اللائقة تلقائيًا في بحث جوجل وبينج ويوتيوب."),
    ControlOption("youtubeRestrictedMode", "وضع يوتيوب المقيّد", "أشد صرامة: يخفي المقاطع الحسّاسة، لكنه يخفي أيضًا كل التعليقات."),
    ControlOption("blockBypass", "منع وسائل التحايل", "يمنع تطبيقات VPN والبروكسي التي تُستخدم للالتفاف على الحجب."),
)

/** Security protections (booleans under /security). */
val SECURITY: List<SettingOption> = listOf(
    SettingOption("threatIntelligenceFeeds", "حجب المواقع الخبيثة", "يمنع المواقع الضارة المعروفة من الفتح على أجهزتك.", recommended = true),
    SettingOption("aiThreatDetection", "كشف التهديدات الجديدة", "يكتشف المواقع الخطيرة الجديدة تلقائيًا بالذكاء الاصطناعي.", recommended = true),
    SettingOption("googleSafeBrowsing", "تصفّح جوجل الآمن", "يستعين بقائمة جوجل للمواقع الاحتيالية والخطرة.", recommended = true),
    SettingOption("csam", "حجب محتوى إيذاء الأطفال", "يحجب المواقع المرتبطة بالاعتداء على الأطفال.", recommended = true),
    SettingOption("cryptojacking", "منع تعدين العملات الخفي", "يمنع المواقع من استغلال جهازك لتعدين العملات وإبطائه."),
    SettingOption("dnsRebinding", "الحماية من هجمات الشبكة المنزلية", "يحمي أجهزتك المنزلية من نوع متقدّم من الاختراق.", advanced = true),
    SettingOption("idnHomographs", "حجب المواقع المضلِّلة", "يحجب المواقع المزيّفة التي تستخدم أحرفًا تشبه مواقع شهيرة.", advanced = true),
    SettingOption("typosquatting", "الحماية من الأخطاء الإملائية", "يحجب المواقع المزيّفة القريبة إملائيًا من الأسماء المشهورة.", advanced = true),
    SettingOption("dga", "حجب العناوين المولّدة آليًا", "يحجب العناوين التي تنشئها البرمجيات الخبيثة تلقائيًا.", advanced = true),
    SettingOption("nrd", "حجب المواقع المُسجّلة حديثًا", "المواقع الجديدة جدًا كثيرًا ما تُستخدم في الاحتيال.", advanced = true),
    SettingOption("ddns", "حجب العناوين المتغيّرة", "خيار تقني متقدّم لحجب العناوين التي تتغيّر باستمرار.", advanced = true),
    SettingOption("parking", "حجب الصفحات الفارغة", "يحجب الصفحات المهجورة المليئة بالإعلانات فقط.", advanced = true),
)

/** Ads & trackers blocklists (choose the strength). */
val PRIVACY_BLOCKLISTS: List<SettingOption> = listOf(
    SettingOption("nextdns-recommended", "الحماية الموصى بها", "الخيار الأفضل لمعظم الناس — يحجب الإعلانات والمتتبّعات بتوازن ممتاز.", recommended = true),
    SettingOption("oisd", "حماية شاملة", "قائمة موثوقة تحجب أغلب الإعلانات والمتتبّعات."),
    SettingOption("1hosts-lite", "حماية خفيفة", "حجب أساسي وسريع دون مبالغة."),
    SettingOption("adguard-dns-filter", "حماية AdGuard", "قائمة قوية متخصّصة في حجب الإعلانات."),
    SettingOption("energized-ultimate", "حماية صارمة جدًا", "حجب مكثّف — قد يعطّل بعض المواقع أحيانًا."),
    SettingOption("stevenblack", "قائمة المجتمع", "قائمة مفتوحة واسعة الانتشار يديرها المجتمع."),
)

/** Native OS/device tracking to block. */
val PRIVACY_NATIVES: List<SettingOption> = listOf(
    SettingOption("apple", "أبل"),
    SettingOption("samsung", "سامسونج"),
    SettingOption("huawei", "هواوي"),
    SettingOption("windows", "ويندوز"),
    SettingOption("xiaomi", "شاومي"),
    SettingOption("amazon", "أمازون"),
    SettingOption("roku", "روكو"),
    SettingOption("sonos", "سونوس"),
)

/** Ids forced on, server-side too — a relapse can never switch these off. */
val LOCKED_CATEGORIES = setOf("porn")
val LOCKED_SECURITY = setOf("csam")

/** Mirrors LOCKED_CONTROLS in lib/nextdns-settings.ts — the server re-forces these. */
val LOCKED_CONTROLS = setOf("safeSearch", "blockBypass")

/** Loosely validate + normalize a domain (strip scheme/path, lowercase). */
fun cleanDomain(raw: String): String? {
    val host = raw.trim().lowercase()
        .replace(Regex("^https?://"), "")
        .replace(Regex("/.*$"), "")
        .replace(Regex("^\\*\\."), "")
    return if (Regex("^[a-z0-9.-]+\\.[a-z]{2,}$").matches(host)) host else null
}
