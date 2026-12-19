package com.weqaya.protect.vpn

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

/**
 * DNS-over-HTTPS (RFC 8484) to the same NextDNS profile — the fallback for
 * networks where DoT's port 853 is blocked or tampered with.
 *
 * Same privacy shape as [DotClient]: only the DNS message travels, encrypted,
 * straight to the user's own profile; OkHttp verifies the certificate and the
 * hostname. The app is excluded from its own tunnel, so these sockets go out
 * over the real network, never back into us.
 *
 * @param dotHostname the profile's DoT name, `<profileId>.dns.nextdns.io`. The
 * profile id moves into the URL path, which is how NextDNS identifies it on DoH.
 */
class DohClient(dotHostname: String) {

    private val url = "https://dns.nextdns.io/" + dotHostname.substringBefore('.')

    suspend fun query(query: ByteArray): ByteArray? = withContext(Dispatchers.IO) {
        runCatching {
            val request = Request.Builder()
                .url(url)
                .header("Accept", DNS_MESSAGE)
                .post(query.toRequestBody(DNS_MESSAGE.toMediaType()))
                .build()
            http.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@use null
                response.body?.bytes()?.takeIf { it.size >= 12 }
            }
        }.onFailure { VpnLog.w("DoH query failed", it) }.getOrNull()
    }

    private companion object {
        const val DNS_MESSAGE = "application/dns-message"

        /** One client for the whole process: it keeps the HTTP/2 connection warm. */
        val http: OkHttpClient by lazy {
            OkHttpClient.Builder()
                .connectTimeout(5, TimeUnit.SECONDS)
                .readTimeout(5, TimeUnit.SECONDS)
                .callTimeout(8, TimeUnit.SECONDS)
                .retryOnConnectionFailure(true)
                .build()
        }
    }
}
