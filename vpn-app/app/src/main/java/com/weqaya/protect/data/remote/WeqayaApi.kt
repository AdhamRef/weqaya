package com.weqaya.protect.data.remote

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

/*
  The Weqaya mobile API.

  Every call here is about *the account and this device's protection status*.
  There is deliberately no endpoint that could carry browsing data, because the
  app never sees any: DNS goes phone → NextDNS directly, and the tunnel is local.
  If a future endpoint here would need a resolved hostname, that is the signal
  that the design has gone wrong.
*/

@Serializable
data class LoginRequest(val phone: String, val password: String)

@Serializable
data class AccountDto(val id: String, val name: String, val phone: String)

@Serializable
data class LoginResponse(val token: String, val user: AccountDto)

@Serializable
data class ProfileDto(
    val profileId: String,
    val dnsHostname: String,
    val displayName: String,
)

@Serializable
data class ProfilesResponse(val user: AccountDto, val profiles: List<ProfileDto>)

@Serializable
data class HeartbeatRequest(
    val deviceId: String,
    val nextDnsId: String? = null,
    val vpnRunning: Boolean,
    val batteryOptimizationEnabled: Boolean,
    val androidVersion: String,
    val manufacturer: String,
    val model: String,
)

@Serializable
data class HeartbeatResponse(
    val ok: Boolean = true,
    /** Server-chosen cadence, so it can be tuned without an app release. */
    val nextHeartbeatMs: Long? = null,
)

@Serializable
data class ProtectionStoppedRequest(
    val deviceId: String,
    val nextDnsId: String? = null,
    val reason: String,
    val androidVersion: String,
    val manufacturer: String,
    val model: String,
)

@Serializable
data class ApiErrorBody(val error: ApiErrorDetail? = null)

@Serializable
data class ApiErrorDetail(
    /** Stable machine key. The app branches on this, never on `message`. */
    val code: String,
    /** Arabic copy from the server; shown as-is when we have nothing better. */
    @SerialName("message") val message: String = "",
)

interface WeqayaApi {

    @POST("api/mobile/login")
    suspend fun login(@Body body: LoginRequest): Response<LoginResponse>

    @GET("api/mobile/profiles")
    suspend fun profiles(): Response<ProfilesResponse>

    @POST("api/mobile/heartbeat")
    suspend fun heartbeat(@Body body: HeartbeatRequest): Response<HeartbeatResponse>

    @POST("api/mobile/protection-stopped")
    suspend fun protectionStopped(@Body body: ProtectionStoppedRequest): Response<Unit>
}
