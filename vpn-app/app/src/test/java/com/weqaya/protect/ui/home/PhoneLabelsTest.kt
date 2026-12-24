package com.weqaya.protect.ui.home

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The names our guides point at, when the phone's own can't be read. */
class PhoneLabelsTest {
    @Test fun `an Arabic phone gets Arabic names, any other gets English`() {
        assertEquals("سماح", PhoneLabels(arabic = true)[PhoneLabel.Allow])
        assertEquals("Allow", PhoneLabels(arabic = false)[PhoneLabel.Allow])
    }

    @Test fun `every button has a name in both`() {
        PhoneLabel.entries.forEach { assertTrue(it.name, it.ar.isNotBlank() && it.en.isNotBlank()) }
    }
}
