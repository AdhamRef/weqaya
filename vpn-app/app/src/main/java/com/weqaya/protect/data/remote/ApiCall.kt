package com.weqaya.protect.data.remote

import com.weqaya.protect.domain.Outcome
import kotlinx.serialization.json.Json
import retrofit2.Response
import java.io.IOException
import javax.net.ssl.SSLPeerUnverifiedException

/**
 * The single place an HTTP response becomes an [Outcome].
 *
 * Every repository funnels through here so the mapping from status code to app
 * behaviour is decided once. The important one is 401 → [Outcome.Failure.Auth],
 * because that is the only thing allowed to sign a user out; if each repository
 * mapped its own errors, one of them would eventually get that wrong and either
 * strand a signed-in user or silently drop protection.
 */
suspend fun <T> apiCall(
    json: Json,
    block: suspend () -> Response<T>,
): Outcome<T> = try {
    val response = block()
    if (response.isSuccessful) {
        @Suppress("UNCHECKED_CAST")
        val body = response.body() ?: Unit as T
        Outcome.Ok(body)
    } else {
        when (response.code()) {
            401 -> Outcome.Failure.Auth
            in 500..599 -> Outcome.Failure.Server
            else -> parseError(json, response)
        }
    }
} catch (e: SSLPeerUnverifiedException) {
    // Certificate pinning rejected the chain: either a MITM, or our pins are
    // stale. Surfaced as a network failure rather than a crash — the user can't
    // act on it, and we must not fall back to an unpinned retry.
    Outcome.Failure.Network
} catch (e: IOException) {
    Outcome.Failure.Network
} catch (e: Exception) {
    Outcome.Failure.Unknown
}

private fun <T> parseError(json: Json, response: Response<T>): Outcome.Failure {
    val raw = runCatching { response.errorBody()?.string() }.getOrNull()
        ?: return Outcome.Failure.Unknown
    val detail = runCatching { json.decodeFromString<ApiErrorBody>(raw).error }.getOrNull()
        ?: return Outcome.Failure.Unknown
    return Outcome.Failure.Api(detail.code, detail.message)
}
