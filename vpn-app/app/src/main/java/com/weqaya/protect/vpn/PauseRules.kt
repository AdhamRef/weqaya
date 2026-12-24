package com.weqaya.protect.vpn

/**
 * Does a blocked lookup deserve «وقفة», the calm screen? Pure, like [FilterEvidence],
 * so every rule is tested (PauseRulesTest).
 *
 * A wrong notice is worse than a missed one: ads, trackers and background lookups are
 * blocked all day, and most have nothing to do with what the person is doing. So all
 * of these must hold: the name looks like an adult site's own page, a browser asked,
 * the answer is a block, and there was no notice in the last [REST_MS].
 *
 * The name lives in memory for this decision only. It is never kept, logged or shown.
 */
class PauseRules(private val now: () -> Long) {

    enum class Sight {
        Ordinary,
        /** Reads like an adult site. Enough only when a browser is known to be asking. */
        Likely,
        /** The front page of a well-known adult site. Enough even when nobody can say who asked. */
        Known,
    }

    enum class Asker { Browser, OtherApp, Unknown }

    /** No notice before this moment. The time is all that is remembered, never the name. */
    @Volatile private var restUntil = Long.MIN_VALUE

    /** Runs for every lookup: reads the name and nothing else, and not even that while resting. */
    fun sight(query: ByteArray): Sight {
        if (now() < restUntil) return Sight.Ordinary
        return FilterEvidence.queryName(query)?.let(::judge) ?: Sight.Ordinary
    }

    /**
     * True at most once every [REST_MS], which also makes the A, AAAA and HTTPS lookups
     * of one page count once.
     */
    fun deserves(sight: Sight, asker: Asker, answer: ByteArray): Boolean {
        val enough = when (asker) {
            Asker.Browser -> sight != Sight.Ordinary
            Asker.Unknown -> sight == Sight.Known
            Asker.OtherApp -> false
        }
        if (!enough || !BlockedAnswer.matches(answer)) return false
        // Lookups are answered in parallel: only one of them may win.
        return synchronized(this) {
            val time = now()
            val first = time >= restUntil
            if (first) restUntil = time + REST_MS
            first
        }
    }

    companion object {
        const val REST_MS = 10 * 60_000L

        internal fun judge(name: String): Sight {
            val labels = name.split('.')
            if (labels.size < 2) return Sight.Ordinary
            val last = labels.last()
            // "example" in both example.com and example.co.uk.
            val underTwo = labels.size > 2 && last.length == 2 && labels[labels.size - 2] in SECOND_LEVEL
            val site = labels.size - if (underTwo) 3 else 2

            val brand = isBrand(labels[site])
            val at = when {
                brand || last in ADULT_ENDINGS -> site
                else -> (0..site).firstOrNull { madeOfAdultWords(labels[it]) } ?: return Sight.Ordinary
            }
            // cdn., ads., static.: pieces that other pages load, not a page someone opened.
            val before = labels.subList(0, at)
            return when {
                before.any { it !in PAGE_PREFIXES } -> Sight.Ordinary
                brand && before.all { it == "www" || it == "m" } -> Sight.Known
                else -> Sight.Likely
            }
        }

        /** Mirrors only add a number: xvideos2, xhamster19. */
        private fun isBrand(label: String) =
            label in BRANDS || label.trimEnd('0', '1', '2', '3', '4', '5', '6', '7', '8', '9') in BRANDS

        /**
         * The whole label must split into the words below, at least one of them adult.
         * That is what keeps essex, middlesex, sex-education and Thai names like
         * siriporn out: something is always left over.
         */
        private fun madeOfAdultWords(label: String): Boolean {
            if (ADULT_WORDS.none { it in label }) return false
            // Sites that help people stop.
            if ("pornfree" in label || "porn-free" in label) return false
            // For each position: 0 can't be reached, 1 by plain words, 2 with an adult one.
            val reach = IntArray(label.length + 1)
            reach[0] = 1
            for (i in label.indices) {
                if (reach[i] == 0) continue
                if (label[i] == '-' || label[i] in '0'..'9') {
                    reach[i + 1] = reach[i + 1] or reach[i]
                    continue
                }
                for (w in ADULT_WORDS) if (label.startsWith(w, i)) reach[i + w.length] = reach[i + w.length] or 2
                for (w in PLAIN_WORDS) if (label.startsWith(w, i)) reach[i + w.length] = reach[i + w.length] or reach[i]
            }
            return (reach[label.length] and 2) != 0
        }

        private val SECOND_LEVEL = setOf("com", "co", "net", "org", "gov", "edu", "ac")
        private val ADULT_ENDINGS = setOf("xxx", "porn", "sex", "adult")

        /** What may stand before a site's own name when a person opens it: www, mobile, a language. */
        private val PAGE_PREFIXES = setOf(
            "www", "m", "mobile", "web", "wap",
            "ar", "en", "fr", "es", "de", "it", "pt", "ru", "tr", "nl", "pl", "id", "hi", "fa", "ja", "jp", "zh", "ko",
        )

        /** Only names that mean nothing else. */
        private val BRANDS = setOf(
            "pornhub", "xvideos", "xnxx", "xhamster", "redtube", "youporn", "tube8", "spankbang", "eporner",
            "youjizz", "tnaflix", "hqporner", "porntrex", "sxyprn", "motherless", "thumbzilla", "erome",
            "onlyfans", "fansly", "chaturbate", "stripchat", "bongacams", "livejasmin", "brazzers", "bangbros",
            "nhentai", "hanime", "rule34", "literotica", "adultfriendfinder",
        )

        private val ADULT_WORDS = listOf(
            "sex", "sexo", "sexe", "seks", "porn", "porno", "pornos", "xxx", "xnxx", "hentai", "milf", "milfs",
            "nudes", "blowjob", "gangbang", "camgirl", "camgirls",
        )

        /** Ordinary alone; seen beside an adult word they complete a site's name. */
        private val PLAIN_WORDS = listOf(
            "free", "hd", "tube", "tubes", "video", "videos", "vid", "vids", "movie", "movies", "film", "films",
            "aflam", "arab", "arabs", "arabic", "egypt", "masr", "indian", "hot", "best", "top", "my", "new", "real",
            "live", "cam", "cams", "chat", "hub", "site", "sites", "web", "world", "star", "stars", "pics", "photos",
            "gif", "gifs", "comics", "watch", "online", "tv", "club", "zone", "girl", "girls", "amateur",
        )
    }
}

/**
 * Is this DNS answer a block by the filtering service? Its block page has no fixed
 * address, so an address is never compared: only the block page's name, the "nowhere"
 * addresses, and the standard "filtered" note.
 */
object BlockedAnswer {
    private const val TYPE_A = 1
    private const val TYPE_CNAME = 5
    private const val TYPE_AAAA = 28
    private const val TYPE_OPT = 41
    private const val OPTION_EDE = 15
    private const val EDE_FILTERED = 17

    /** Every label followed by its dot, as [isBlockPage] walks it. */
    private const val BLOCK_PAGE = "blockpage.nextdns.io."

    /** A real name needs one or two pointers; a loop never ends. */
    private const val MAX_HOPS = 8

    /** Anything cut short or malformed is simply not a block. Never throws. */
    fun matches(m: ByteArray): Boolean {
        if (m.size < 12 || (m.u8(2) and 0x80) == 0 || m.u16(4) != 1) return false
        val answers = m.u16(6)
        val records = answers + m.u16(8) + m.u16(10)
        var i = afterName(m, 12) + 4
        // Each turn moves at least 11 bytes on, so a made-up count can't keep this busy.
        repeat(records) { n ->
            val head = afterName(m, i)
            if (head + 10 > m.size) return false
            val type = m.u16(head)
            val data = head + 10
            val length = m.u16(head + 8)
            if (data + length > m.size) return false
            val blocked = when {
                type == TYPE_OPT -> n >= answers && saysFiltered(m, data, data + length)
                n >= answers -> false
                type == TYPE_CNAME -> isBlockPage(m, data)
                type == TYPE_A -> length == 4 && allZero(m, data, 4)
                type == TYPE_AAAA -> length == 16 && allZero(m, data, 16)
                else -> false
            }
            if (blocked) return true
            i = data + length
        }
        return false
    }

    private fun ByteArray.u8(i: Int) = this[i].toInt() and 0xFF
    private fun ByteArray.u16(i: Int) = (u8(i) shl 8) or u8(i + 1)

    private fun allZero(m: ByteArray, from: Int, count: Int) = (from until from + count).all { m[it].toInt() == 0 }

    /** Where the name at [start] ends. Past the end of the message when it is broken. */
    private fun afterName(m: ByteArray, start: Int): Int {
        var i = start
        while (i < m.size) {
            val length = m.u8(i)
            when {
                length == 0 -> return i + 1
                length >= 0xC0 -> return i + 2
                length > 63 -> return m.size
                else -> i += length + 1
            }
        }
        return m.size
    }

    /** Compares in place, following compression pointers. */
    private fun isBlockPage(m: ByteArray, start: Int): Boolean {
        var i = start
        var at = 0
        var hops = 0
        while (i < m.size) {
            val length = m.u8(i)
            when {
                length == 0 -> return at == BLOCK_PAGE.length
                length >= 0xC0 -> {
                    if (i + 1 >= m.size || ++hops > MAX_HOPS) return false
                    i = ((length and 0x3F) shl 8) or m.u8(i + 1)
                }
                length > 63 || i + length >= m.size || at + length >= BLOCK_PAGE.length -> return false
                else -> {
                    for (k in 1..length) {
                        if (m.u8(i + k).toChar().lowercaseChar() != BLOCK_PAGE[at++]) return false
                    }
                    if (BLOCK_PAGE[at++] != '.') return false
                    i += length + 1
                }
            }
        }
        return false
    }

    /** The OPT record's options: code, length, value; for EDE the value opens with its number. */
    private fun saysFiltered(m: ByteArray, from: Int, end: Int): Boolean {
        var i = from
        while (i + 4 <= end) {
            val length = m.u16(i + 2)
            if (i + 4 + length > end) return false
            if (m.u16(i) == OPTION_EDE && length >= 2 && m.u16(i + 4) == EDE_FILTERED) return true
            i += 4 + length
        }
        return false
    }
}
