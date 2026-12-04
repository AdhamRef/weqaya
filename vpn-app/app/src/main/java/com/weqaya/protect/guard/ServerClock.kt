package com.weqaya.protect.guard

import com.weqaya.protect.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

/**
 * The time according to our server, not the phone.
 *
 * The waiting period before protection can be lifted is the whole point of the
 * commitment; if it were measured on the phone's clock, moving the date forward
 * three days would skip it. The HTTP `Date` header can't be moved that way.
 */
object ServerClock {
    suspend fun now(): Long? = withContext(Dispatchers.IO) {
        runCatching {
            val conn = URL(BuildConfig.BASE_URL).openConnection() as HttpURLConnection
            try {
                conn.requestMethod = "HEAD"
                conn.connectTimeout = 8_000
                conn.readTimeout = 8_000
                conn.instanceFollowRedirects = false
                conn.connect()
                conn.date.takeIf { it > 0 }
            } finally {
                conn.disconnect()
            }
        }.getOrNull()
    }
}
