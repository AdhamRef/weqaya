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

/** Answered like a sign-in: the session goes on with the new details. */
@Serializable
data class AccountEditRequest(
    val name: String,
    val phone: String,
    val password: String? = null,
    val currentPassword: String? = null,
)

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
    /** Our own link they came from, and what they said brought them. Both may be unknown. */
    val source: String? = null,
    val heardFrom: String? = null,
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
    val name: String?,
    /** Setup steps still open, so support can offer help with exactly those. */
    val openSteps: List<String>,
    val events: List<JourneyEvent> = emptyList(),
)

/**
 * A setup step tried on this phone, by the kinds the server knows (lib/journey.ts). Only
 * our own steps: never a site, never another app.
 */
@Serializable
data class JourneyEvent(val kind: String, val detail: String, val at: Long)

/** Which phone this is, before any protection runs on it. */
@Serializable
data class DeviceRequest(
    val deviceId: String,
    val androidVersion: String,
    val manufacturer: String,
    val model: String,
    val name: String?,
    val events: List<JourneyEvent> = emptyList(),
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
    /** How long this protection has really run. Missing from older servers. */
    val days: DaysDto? = null,
    /** A fresh session token, sent before the old one runs out. */
    val token: String? = null,
)

/** [week]: how many of the last seven days. */
@Serializable
data class DaysDto(val total: Int, val week: Int)

@Serializable
data class ProtectionStoppedRequest(
    val deviceId: String,
    val nextDnsId: String? = null,
    val reason: String,
    val androidVersion: String,
    val manufacturer: String,
    val model: String,
    val name: String?,
)

@Serializable
data class SettingsResponse(
    val name: String? = null,
    val settings: ProfileSettings,
    /** `kind:id`, e.g. "app:tiktok". */
    val locks: List<String> = emptyList(),
    /** Missing means a server older than this app: assume it waits. */
    val held: Boolean = true,
    val waits: List<WaitDto> = emptyList(),
)

@Serializable
data class WaitDto(val block: String, val leftMs: Long)

@Serializable
data class BlockStepBody(val block: String, val step: String)

@Serializable
data class BlockStepResponse(val off: Boolean = false, val tooEarly: Boolean = false, val waits: List<WaitDto>? = null)

/** What was really saved, when it isn't what was sent. */
@Serializable
data class SaveSettingsResponse(val settings: ProfileSettings? = null)

@Serializable
data class LocksBody(val blocks: List<String>)

@Serializable
data class LocksResponse(val locks: List<String> = emptyList())

@Serializable
data class SaveSettingsRequest(
    val settings: ProfileSettings,
    /** This version knows a save never drops a saved block. No default, or it wouldn't be sent. */
    val keeps: Boolean,
)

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
    val eraseAtMs: Long? = null,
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
    /** Where to reach them. */
    val phone: String? = null,
    /** Tells the server this version shows the date, so a deletion may run by itself. */
    val auto: Boolean = false,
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

/** [id] is ours, and stays the same on a retry, so nothing is sent twice. [phone]: where to reach them. */
@Serializable
data class SendMessageRequest(val id: String, val topic: String, val text: String, val deviceId: String, val phone: String)

/** Who is offering comes from the token. */
@Serializable
data class VolunteerRequest(
    val ways: List<String>,
    val note: String,
    val phone: String,
    val age: String,
    val occupation: String,
    val job: String,
    val gender: String,
    val city: String,
    val hours: String,
    val skills: List<String>,
    val skillsNote: String,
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

    @POST("api/mobile/register")
    suspend fun register(@Body body: RegisterRequest): Response<LoginResponse>

    @PATCH("api/mobile/account")
    suspend fun updateAccount(@Body body: AccountEditRequest): Response<LoginResponse>

    @GET("api/mobile/profiles")
    suspend fun profiles(): Response<ProfilesResponse>

    @GET("api/mobile/profiles/{id}/settings")
    suspend fun settings(@Path("id") id: String): Response<SettingsResponse>

    @PATCH("api/mobile/profiles/{id}/settings")
    suspend fun saveSettings(
        @Path("id") id: String,
        @Body body: SaveSettingsRequest,
    ): Response<SaveSettingsResponse>

    @POST("api/mobile/profiles/{id}/blocks")
    suspend fun changeBlock(@Path("id") id: String, @Body body: BlockStepBody): Response<BlockStepResponse>

    @POST("api/mobile/profiles/{id}/locks")
    suspend fun lockBlocks(@Path("id") id: String, @Body body: LocksBody): Response<LocksResponse>

    @GET("api/mobile/profiles/{id}/guides")
    suspend fun guides(@Path("id") id: String, @Query("phone") phone: String): Response<GuidesResponse>

    @POST("api/mobile/device")
    suspend fun device(@Body body: DeviceRequest): Response<Unit>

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
