package com.weqaya.protect.ui.home

import org.junit.Assert.assertEquals
import org.junit.Test

class GreetingTest {
    private fun at(hour: Int, friday: Boolean = false) = Greeting.at(hour, friday)

    @Test fun `each part of the day has its own words`() {
        assertEquals(Greeting.Night, at(3))
        assertEquals(Greeting.Morning, at(4))
        assertEquals(Greeting.Morning, at(11))
        assertEquals(Greeting.Day, at(12))
        assertEquals(Greeting.Evening, at(17))
        assertEquals(Greeting.Evening, at(21))
        assertEquals(Greeting.Night, at(22))
        assertEquals(Greeting.Night, at(0))
    }

    @Test fun `Friday is greeted until its evening`() {
        assertEquals(Greeting.Night, at(2, friday = true))
        assertEquals(Greeting.Friday, at(9, friday = true))
        assertEquals(Greeting.Friday, at(16, friday = true))
        assertEquals(Greeting.Evening, at(17, friday = true))
    }
}
