package com.weqaya.protect.data.remote

import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.SetupGuide
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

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

/**
 * The full assessment, in the website's own vocabulary — the server validates
 * every field against the same allow-lists the web questionnaire uses. Optional
 * fields are omitted rather than sent empty (`encodeDefaults` is off), so an
 * answer the person never reached never overrides a server default.
 */
@Serializable
data class QuestionnaireAnswers(
    val audience: String,
    val block: List<String>,
    val devices: List<String>,
    val apps: List<String> = emptyList(),
    val safeSearch: Boolean = true,
    val blockBypass: Boolean = true,
    val denylist: List<String> = emptyList(),
)

@Serializable
data class RegisterRequest(
    val name: String,
    val phone: String,
    val password: String,
    val answers: QuestionnaireAnswers,
)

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
    /** An answer to a request is waiting: fetch it. */
    val syncRequests: Boolean = false,
    /** When we answered a message they haven't opened yet. */
    val replyAtMs: Long? = null,
    /** A fresh session token, sent before the old one runs out. */
    val token: String? = null,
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
data class SettingsResponse(val name: String? = null, val settings: ProfileSettings)

@Serializable
data class SaveSettingsRequest(val settings: ProfileSettings)

@Serializable
data class GuidesResponse(val guides: List<SetupGuide> = emptyList())

@Serializable
data class ReviewDto(
    val id: String,
    val kind: String,
    val status: String,
    val answeredAtMs: Long? = null,
    val reply: String = "",
    val allowUninstall: Boolean = false,
    val delivered: Boolean = false,
)

@Serializable
data class ReviewsResponse(val requests: List<ReviewDto> = emptyList(), val accountDeleted: Boolean = false)

/** action: "create", "cancel" or "ack"; each uses the fields it needs. */
@Serializable
data class ReviewActionRequest(
    val action: String,
    val deviceId: String,
    val kind: String? = null,
    val reason: String? = null,
    val details: String? = null,
    val wantsUninstall: Boolean = false,
    val wantsHelp: Boolean = false,
    val id: String? = null,
    val answeredAtMs: Long? = null,
)

@Serializable
data class MessageDto(
    val id: String,
    val fromTeam: Boolean,
    val topic: String = "",
    val text: String,
    val atMs: Long,
)

@Serializable
data class MessagesResponse(val messages: List<MessageDto> = emptyList())

@Serializable
data class ReplyPeekResponse(val replyAtMs: Long? = null)

/** [id] is ours, and stays the same on a retry, so nothing is sent twice. */
@Serializable
data class SendMessageRequest(val id: String, val topic: String, val text: String)

/** Who is offering comes from the token. */
@Serializable
data class VolunteerRequest(val ways: List<String>, val note: String)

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

    @POST("api/mobile/register")
    suspend fun register(@Body body: RegisterRequest): Response<LoginResponse>

    @GET("api/mobile/profiles")
    suspend fun profiles(): Response<ProfilesResponse>

    @GET("api/mobile/profiles/{id}/settings")
    suspend fun settings(@Path("id") id: String): Response<SettingsResponse>

    @PATCH("api/mobile/profiles/{id}/settings")
    suspend fun saveSettings(
        @Path("id") id: String,
        @Body body: SaveSettingsRequest,
    ): Response<Unit>

    @GET("api/mobile/profiles/{id}/guides")
    suspend fun guides(@Path("id") id: String): Response<GuidesResponse>

    @POST("api/mobile/heartbeat")
    suspend fun heartbeat(@Body body: HeartbeatRequest): Response<HeartbeatResponse>

    @GET("api/mobile/requests")
    suspend fun reviews(@Query("deviceId") deviceId: String): Response<ReviewsResponse>

    @POST("api/mobile/requests")
    suspend fun reviewAction(@Body body: ReviewActionRequest): Response<ReviewsResponse>

    /** Opening the conversation: marks our replies as read. */
    @GET("api/mobile/messages")
    suspend fun messages(): Response<MessagesResponse>

    @GET("api/mobile/messages?peek=1")
    suspend fun peekReply(): Response<ReplyPeekResponse>

    @POST("api/mobile/messages")
    suspend fun sendMessage(@Body body: SendMessageRequest): Response<MessagesResponse>

    @POST("api/mobile/volunteer")
    suspend fun volunteer(@Body body: VolunteerRequest): Response<Unit>

    @POST("api/mobile/protection-stopped")
    suspend fun protectionStopped(@Body body: ProtectionStoppedRequest): Response<Unit>
}
