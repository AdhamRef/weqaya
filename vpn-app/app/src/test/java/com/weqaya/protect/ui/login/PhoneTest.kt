package com.weqaya.protect.ui.login

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PhoneTest {

    /** An Arabic keyboard must reach the server as the same number. */
    @Test fun arabicDigitsBecomeLatin() {
        assertEquals("+201001234567", toE164("+20", "٠١٠٠١٢٣٤٥٦٧"))
        assertEquals("+201001234567", toE164("+20", "۰۱۰۰۱۲۳۴۵۶۷"))
    }

    @Test fun latinNumbersAreUnchanged() {
        assertEquals("+201001234567", toE164("+20", "0100 123 4567"))
        assertEquals("", toE164("+20", "0"))
    }

    @Test fun everyArabCountryIsOffered() {
        val arab = "EG SA AE KW QA BH OM PS SY JO LB IQ YE SD LY TN DZ MA MR SO DJ KM".split(" ")
        assertEquals(arab, COUNTRIES.take(22).map { it.code })
        assertEquals(COUNTRIES.size, COUNTRIES.map { it.code }.toSet().size)
    }

    /** A number is read back as the country it was written with. */
    @Test fun numbersSplitBackToTheirCountry() {
        COUNTRIES.filter { it.code != "CA" }.forEach { c ->
            assertEquals(c.name, c to "512345678", parsePhone(toE164(c.dial, "512345678")))
        }
    }

    @Test fun countriesAreFoundHoweverTheyAreSpelled() {
        fun codes(q: String) = findCountries(q).map { it.code }
        assertEquals(listOf("SY"), codes("سوريا"))
        assertEquals(listOf("PS"), codes(" فلسطين "))
        assertEquals("AE", codes("الامارات").single())
        assertEquals("SA", codes("سعوديه").single())
        assertEquals(listOf("SY"), codes("+٩٦٣"))
        assertEquals(listOf("SY"), codes("00963"))
        assertEquals(COUNTRIES, findCountries("  "))
        assertTrue(codes("zz").isEmpty())
    }

    @Test fun anotherNumberNeedsEnoughDigits() {
        val known = PhoneAnswer().knowing("+963944123456")
        assertTrue(known.ready)
        assertEquals("+963944123456", known.e164)
        assertEquals("SY", known.country.code)
        assertFalse(known.copy(same = false).ready)
        assertFalse(known.copy(same = false, national = "94412").ready)
        assertTrue(known.copy(same = false, national = "944123457").ready)
        // Nothing read yet: nothing asked, nothing claimed.
        assertTrue(PhoneAnswer().ready)
        assertEquals("", PhoneAnswer().e164)
    }
}
