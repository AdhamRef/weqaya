package com.weqaya.protect.data.remote

import com.weqaya.protect.domain.Outcome
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import retrofit2.Response
import java.io.IOException

/**
 * apiCall is the single chokepoint where a status code becomes an app decision.
 * The mapping it owns — especially 401 → Auth, the only sign-out trigger — is
 * load-bearing enough to pin down explicitly.
 */
class ApiCallTest {

    private val json = Json { ignoreUnknownKeys = true }

    @Test
    fun `success wraps the body`() = runTest {
        val outcome = apiCall(json) { Response.success("hello") }
        assertEquals(Outcome.Ok("hello"), outcome)
    }

    @Test
    fun `401 maps to Auth - the only sign-out path`() = runTest {
        val outcome = apiCall(json) {
            Response.error<String>(401, "".toResponseBody("application/json".toMediaType()))
        }
        assertEquals(Outcome.Failure.Auth, outcome)
    }

    @Test
    fun `5xx maps to Server, not Auth`() = runTest {
        val outcome = apiCall(json) {
            Response.error<String>(503, "".toResponseBody("application/json".toMediaType()))
        }
        assertEquals(Outcome.Failure.Server, outcome)
    }

    @Test
    fun `a coded error body is parsed into Api`() = runTest {
        val body = """{"error":{"code":"too_many_attempts","message":"بطّئ"}}"""
            .toResponseBody("application/json".toMediaType())
        val outcome = apiCall(json) { Response.error<String>(429, body) }

        assertTrue(outcome is Outcome.Failure.Api)
        outcome as Outcome.Failure.Api
        assertEquals("too_many_attempts", outcome.code)
    }

    @Test
    fun `IOException maps to Network - the retryable failure`() = runTest {
        val outcome = apiCall<String>(json) { throw IOException("offline") }
        assertEquals(Outcome.Failure.Network, outcome)
    }

    @Test
    fun `a pinning rejection maps to Network, never a crash`() = runTest {
        val outcome = apiCall<String>(json) {
            throw javax.net.ssl.SSLPeerUnverifiedException("pin mismatch")
        }
        // Surfaced as an ordinary network failure — the user can't act on the
        // distinction, and we must not retry unpinned.
        assertEquals(Outcome.Failure.Network, outcome)
    }
}
