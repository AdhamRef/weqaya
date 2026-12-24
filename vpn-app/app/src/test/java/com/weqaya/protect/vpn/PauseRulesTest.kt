package com.weqaya.protect.vpn

import com.weqaya.protect.vpn.PauseRules.Asker
import com.weqaya.protect.vpn.PauseRules.Sight
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PauseRulesTest {
    private var clock = 0L
    private val rules = PauseRules { clock }

    /* ── Building messages ── */

    private fun bytes(vararg v: Int) = ByteArray(v.size) { v[it].toByte() }
    private fun u16(v: Int) = bytes(v shr 8, v and 0xFF)
    private fun name(n: String) =
        n.split('.').fold(ByteArray(0)) { all, l -> all + bytes(l.length) + l.toByteArray() } + bytes(0)

    private fun query(n: String, type: Int = 1) = u16(7) + u16(0x0100) + u16(1) + ByteArray(6) + name(n) + u16(type) + u16(1)

    private fun record(type: Int, data: ByteArray, owner: ByteArray = bytes(0xC0, 12)) =
        owner + u16(type) + u16(1) + ByteArray(4) + u16(data.size) + data

    private fun answer(vararg records: ByteArray, extra: List<ByteArray> = emptyList(), n: String = "a.com") =
        u16(7) + u16(0x8180) + u16(1) + u16(records.size) + u16(0) + u16(extra.size) +
            name(n) + u16(1) + u16(1) +
            records.fold(ByteArray(0)) { a, r -> a + r } + extra.fold(ByteArray(0)) { a, r -> a + r }

    private fun ede(code: Int, before: ByteArray = ByteArray(0)) =
        record(41, before + u16(15) + u16(2) + u16(code), owner = bytes(0))

    private val nowhere = answer(record(1, ByteArray(4)))
    private val real = answer(record(1, bytes(93, 184, 216, 34)))
    private val toBlockPage = record(5, name("blockpage.nextdns.io"))

    /* ── Is it a block? ── */

    @Test fun theWaysABlockIsAnswered() {
        assertTrue("CNAME", BlockedAnswer.matches(answer(toBlockPage, record(1, bytes(1, 2, 3, 4)))))
        assertTrue("CNAME, any case", BlockedAnswer.matches(answer(record(5, name("BlockPage.NextDNS.io")))))
        assertTrue("0.0.0.0", BlockedAnswer.matches(nowhere))
        assertTrue("::", BlockedAnswer.matches(answer(record(28, ByteArray(16)))))
        assertTrue("EDE 17", BlockedAnswer.matches(answer(extra = listOf(ede(17)))))
        assertTrue("EDE after another option", BlockedAnswer.matches(answer(extra = listOf(ede(17, u16(12) + u16(3) + ByteArray(3))))))
    }

    @Test fun ordinaryAnswersAreNotBlocks() {
        assertFalse(BlockedAnswer.matches(real))
        assertFalse("empty", BlockedAnswer.matches(answer()))
        assertFalse("127.0.0.1", BlockedAnswer.matches(answer(record(1, bytes(127, 0, 0, 1)))))
        assertFalse("::1", BlockedAnswer.matches(answer(record(28, ByteArray(15) + bytes(1)))))
        assertFalse("other CNAME", BlockedAnswer.matches(answer(record(5, name("edge.example.net")))))
        assertFalse("longer name", BlockedAnswer.matches(answer(record(5, name("blockpage.nextdns.io.evil.com")))))
        assertFalse("shorter name", BlockedAnswer.matches(answer(record(5, name("blockpage.nextdns")))))
        assertFalse("other EDE", BlockedAnswer.matches(answer(extra = listOf(ede(22)))))
        assertFalse("0.0.0.0 outside the answer", BlockedAnswer.matches(answer(extra = listOf(record(1, ByteArray(4))))))
        assertFalse("a question", BlockedAnswer.matches(query("a.com")))
    }

    @Test fun followsCompressionPointers() {
        // The question is x.nextdns.io, so "nextdns.io" sits at 14: after the header and "1x".
        val m = answer(record(5, bytes(9) + "blockpage".toByteArray() + bytes(0xC0, 14)), n = "x.nextdns.io")
        assertTrue(BlockedAnswer.matches(m))
    }

    @Test(timeout = 5_000) fun survivesPointerLoops() {
        val head = answer().size
        // The CNAME's data starts 12 bytes into its record, and points at itself.
        val data = head + 12
        assertFalse(BlockedAnswer.matches(answer(record(5, bytes(0xC0 or (data shr 8), data and 0xFF)))))
        // A label, then back to that same label, for ever.
        assertFalse(BlockedAnswer.matches(answer(record(5, bytes(1, 'a'.code, 0xC0, data)))))
        assertFalse("past the end", BlockedAnswer.matches(answer(record(5, bytes(0xFF, 0xFF)))))
    }

    @Test(timeout = 20_000) fun neverThrowsOnBrokenData() {
        val whole = answer(record(5, name("x.example.com")), toBlockPage, extra = listOf(ede(17)))
        for (cut in whole.indices) BlockedAnswer.matches(whole.copyOf(cut))
        assertFalse("cut inside the address", BlockedAnswer.matches(nowhere.copyOf(nowhere.size - 1)))
        // Every byte in turn made wrong.
        for (i in whole.indices) for (v in listOf(0, 0x3F, 0x40, 0xC0, 0xFF)) {
            val broken = whole.copyOf().also { it[i] = v.toByte() }
            BlockedAnswer.matches(broken)
            rules.sight(broken)
        }
        val random = java.util.Random(1)
        repeat(20_000) {
            val junk = ByteArray(random.nextInt(80)).also(random::nextBytes)
            BlockedAnswer.matches(junk)
            rules.sight(junk)
        }
    }

    /* ── Does the name look like an adult site? ── */

    private fun expect(sight: Sight, vararg names: String) = names.forEach { assertEquals(it, sight, PauseRules.judge(it)) }

    @Test fun wellKnownSites() =
        expect(Sight.Known, "pornhub.com", "www.pornhub.com", "m.xnxx.com", "xvideos2.com", "xhamster19.com", "tube8.com", "xvideos.co.uk")

    @Test fun likelyNames() = expect(
        Sight.Likely,
        "ar.xvideos.com", "freeporn.com", "free-porn-videos.net", "sex.com", "arabsextube.com", "sex4arab.com",
        "www.something.xxx", "best-porn.blogspot.com", "hentai.tv", "xxx-hd.com",
    )

    /** Names that contain the letters and mean something else. */
    @Test fun innocentNames() = expect(
        Sight.Ordinary,
        "essex.ac.uk", "sussex.ac.uk", "middlesex.gov.uk", "wessexwater.co.uk", "scunthorpe.co.uk", "sexeducation.org",
        "sex-education.org.uk", "same-sex-marriage.org", "newsexpress.com", "topsexpert.com", "pornic.fr", "siriporn.co.th",
        "pornthip.com", "moreporn.co.nz", "sextant.com", "analytics.google.com", "google.com", "example.com", "localhost",
        "youtube.com", "tiktok.com", "reddit.com",
    )

    /** Sites that help people stop. */
    @Test fun helpIsNeverAnAdultSite() = expect(
        Sight.Ordinary, "stopporn.org", "quit-porn.com", "pornaddiction.com", "antiporn.org", "pornfree.org", "porn-free.org", "noporn.com",
    )

    /** What pages load by themselves, or a tracker calls. */
    @Test fun piecesOfPagesAreNotPages() = expect(
        Sight.Ordinary, "cdn.pornhub.com", "ads.xvideos.com", "static.freeporn.com", "ei.phncdn.com", "doubleclick.net", "ads.exoclick.com",
    )

    /* ── Is a notice due? ── */

    private fun ask(n: String, asker: Asker, answer: ByteArray, type: Int = 1) =
        rules.deserves(rules.sight(query(n, type)), asker, answer)

    @Test fun onlyABrowserAndOnlyABlock() {
        assertFalse("not blocked", ask("freeporn.com", Asker.Browser, real))
        assertFalse("another app", ask("pornhub.com", Asker.OtherApp, nowhere))
        assertFalse("another block", ask("tiktok.com", Asker.Browser, nowhere))
        assertTrue(ask("freeporn.com", Asker.Browser, nowhere))
    }

    @Test fun stricterWhenNobodyCanSayWhoAsked() {
        assertFalse(ask("freeporn.com", Asker.Unknown, nowhere))
        assertFalse(ask("ar.pornhub.com", Asker.Unknown, nowhere))
        assertTrue(ask("www.pornhub.com", Asker.Unknown, nowhere))
    }

    @Test fun oneNoticeForAllLookupsAndThenARest() {
        assertTrue(ask("pornhub.com", Asker.Browser, nowhere, type = 1))
        assertFalse("AAAA", ask("pornhub.com", Asker.Browser, answer(record(28, ByteArray(16))), type = 28))
        assertFalse("HTTPS", ask("pornhub.com", Asker.Browser, answer(toBlockPage), type = 65))
        clock = PauseRules.REST_MS - 1
        assertFalse(ask("xnxx.com", Asker.Browser, nowhere))
        clock = PauseRules.REST_MS
        assertTrue(ask("xnxx.com", Asker.Browser, nowhere))
    }

    /** Both were judged before either was answered. */
    @Test fun twoLookupsInFlightCountOnce() {
        val sight = rules.sight(query("pornhub.com"))
        assertTrue(rules.deserves(sight, Asker.Browser, nowhere))
        assertFalse(rules.deserves(sight, Asker.Browser, nowhere))
    }

    /** An ordinary lookup or a refused one must not use up the notice. */
    @Test fun onlyANoticeStartsTheRest() {
        repeat(5) { ask("pornhub.com", Asker.OtherApp, nowhere) }
        assertTrue(ask("pornhub.com", Asker.Browser, nowhere))
    }
}
