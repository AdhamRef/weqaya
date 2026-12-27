package com.weqaya.protect.data

import com.weqaya.protect.data.local.linkIn
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class InstallLinkTest {
    @Test fun `our link is read from the referrer`() {
        assertEquals("ahmed", linkIn("utm_source=ahmed&utm_medium=influencer&utm_campaign=ahmed"))
        assertEquals("ramadan-2", linkIn("utm_campaign=ramadan-2"))
    }

    @Test fun `someone who found the app alone, and anything that isn't ours, has none`() {
        listOf(null, "", "utm_source=google-play&utm_medium=organic", "utm_campaign=", "utm_campaign=a", "utm_campaign=Some Ad!", "utm_campaign=<b>", "gclid=abc")
            .forEach { assertNull(it, linkIn(it)) }
    }
}
