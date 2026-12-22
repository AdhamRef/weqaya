package com.weqaya.protect.ui.login

import org.junit.Assert.assertEquals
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
}
