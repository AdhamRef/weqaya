package com.weqaya.protect.data.repository

import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.ReviewActionRequest
import com.weqaya.protect.data.remote.ReviewDto
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.remote.apiCall
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.map
import com.weqaya.protect.domain.model.ReviewDraft
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.ReviewStatus
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.domain.repository.ReviewRepository
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class ReviewRepositoryImpl @Inject constructor(
    private val api: WeqayaApi,
    private val store: WeqayaStore,
    private val json: Json,
) : ReviewRepository {

    override suspend fun load(): Outcome<Reviews> {
        val device = store.deviceId()
        return apiCall(json) { api.reviews(device) }.map { r ->
            Reviews(r.requests.mapNotNull { it.toDomain() }, r.accountDeleted)
        }
    }

    override suspend fun send(draft: ReviewDraft): Outcome<Reviews> = act(
        ReviewActionRequest(
            action = "create",
            deviceId = store.deviceId(),
            kind = draft.kind.wire,
            reason = draft.reason,
            details = draft.details,
            wantsUninstall = draft.wantsUninstall,
            wantsHelp = draft.wantsHelp,
            phone = draft.phone,
            auto = true,
        ),
    ).also { if (it is Outcome.Ok) store.setContactPhone(draft.phone) }

    override suspend fun cancel(kind: ReviewKind): Outcome<Reviews> =
        act(ReviewActionRequest("cancel", store.deviceId(), kind = kind.wire))

    override suspend fun acknowledge(request: ReviewRequest): Outcome<Reviews> =
        act(ReviewActionRequest("ack", store.deviceId(), id = request.id, answeredAtMs = request.answeredAt))

    private suspend fun act(body: ReviewActionRequest): Outcome<Reviews> =
        apiCall(json) { api.reviewAction(body) }.map { r ->
            Reviews(r.requests.mapNotNull { it.toDomain() }, r.accountDeleted)
        }

    /** Null for anything this version doesn't know, rather than a wrong guess. */
    private fun ReviewDto.toDomain(): ReviewRequest? {
        return ReviewRequest(
            id = id,
            kind = ReviewKind.entries.firstOrNull { it.wire == kind } ?: return null,
            status = when (status) {
                "pending" -> ReviewStatus.Pending
                "approved" -> ReviewStatus.Approved
                "declined" -> ReviewStatus.Declined
                else -> return null
            },
            answeredAt = answeredAtMs,
            reply = reply,
            allowUninstall = allowUninstall,
            delivered = delivered,
            eraseAt = eraseAtMs,
        )
    }
}
