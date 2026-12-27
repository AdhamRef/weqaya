package com.weqaya.protect.domain.model

/**
 * A NextDNS profile the signed-in account owns.
 *
 * Nothing here is secret: the profile id *is* the DNS address, which is why it
 * can live on the device and be shown in the UI without care.
 */
data class Profile(
    val profileId: String,
    /** DoT server name, e.g. "abc123.dns.nextdns.io". Also the TLS SNI + cert identity. */
    val dnsHostname: String,
    val displayName: String,
)

data class Account(
    val id: String,
    val name: String,
    val phone: String,
)

/** What someone changed about their own account. A new number or password needs [currentPassword]. */
data class AccountEdit(
    val name: String,
    val phone: String,
    val newPassword: String? = null,
    val currentPassword: String? = null,
)

/**
 * A completed new-user assessment — the answers the website's questionnaire
 * produces (`Answers` in lib/types.ts), minus everything that only makes sense
 * on the web: the device picker and its follow-ups exist to tailor a *setup
 * guide* for machines you aren't holding, and the app has neither. The server
 * turns this into the account's protection, so every value must match the
 * website's vocabulary exactly.
 */
data class QuestionnaireResult(
    val audience: String,
    val block: List<String>,
    val devices: List<String>,
    /** NextDNS service ids to block outright, e.g. "tiktok". */
    val apps: List<String> = emptyList(),
    val safeSearch: Boolean = true,
    val blockBypass: Boolean = true,
    /** Specific sites the person typed in to always block. */
    val denylist: List<String> = emptyList(),
    /** How they heard about Weqaya, if they said (an id of `HEARD_FROM`). */
    val heardFrom: String? = null,
)

/**
 * What the shield on the home screen shows.
 *
 * Deliberately a sealed hierarchy rather than a boolean: "off", "coming up" and
 * "died on its own" need visibly different treatment, and a boolean would have
 * collapsed the last one into the first — which is the exact case a parent
 * needs to be told about.
 */
sealed interface ProtectionState {
    /** Never started, or the user turned it off. */
    data object Off : ProtectionState

    /** Consent granted, tunnel coming up. */
    data object Connecting : ProtectionState

    data class On(
        val profile: Profile,
        /** Epoch millis the tunnel came up — drives "متصل منذ". */
        val since: Long,
        /**
         * True when the phone's own Private DNS setting is doing the filtering
         * and no tunnel is needed (the two can't run together).
         */
        val native: Boolean = false,
    ) : ProtectionState

    /** The tunnel went down on its own (revoked, killed by the ROM, or crashed). */
    data class Failed(val reason: StopReason) : ProtectionState
}

/**
 * Why protection ended. Sent to /api/mobile/protection-stopped, and chooses the
 * Arabic copy the user sees — "another VPN took over" needs different advice
 * from "your phone killed us in the background".
 */
enum class StopReason(val wire: String) {
    /** The user turned it off. Not an incident — no alert. */
    User("user"),

    /** Consent withdrawn, or another VPN app took the slot. */
    Revoked("revoked"),

    /** The ROM killed the service. The case this whole app has to survive. */
    Killed("killed"),

    Error("error"),
}

/**
 * A request to stop protection on this phone, or to delete the account. A person
 * on our side reads the reason and answers.
 */
data class ReviewRequest(
    val id: String,
    val kind: ReviewKind,
    val status: ReviewStatus,
    /** Epoch ms of the latest answer; changes with every one. Null until then. */
    val answeredAt: Long? = null,
    /** What we wrote back, with the decision or before it. */
    val reply: String = "",
    /** Approved, and the app may be removed too. */
    val allowUninstall: Boolean = false,
    /** The server knows this phone already applied the latest answer. */
    val delivered: Boolean = false,
    /** An open deletion: when it happens by itself. Null on older ones, which wait for us. */
    val eraseAt: Long? = null,
) {
    /** One answer, once: the same request can be answered more than once. */
    val answerKey: String? get() = answeredAt?.let { "$id:$it" }
}

enum class ReviewKind(val wire: String) { Stop("stop"), Delete("delete") }

enum class ReviewStatus { Pending, Approved, Declined }

data class Reviews(
    val requests: List<ReviewRequest> = emptyList(),
    /** The account is gone: let go of everything and sign out. */
    val accountDeleted: Boolean = false,
) {
    fun of(kind: ReviewKind): ReviewRequest? = requests.firstOrNull { it.kind == kind }
}

/** What the person fills in. [reason] is a key the server knows. */
data class ReviewDraft(
    val kind: ReviewKind,
    val reason: String,
    val details: String,
    val wantsUninstall: Boolean,
    val wantsHelp: Boolean,
    /** Where to reach them. Blank for their account's number. */
    val phone: String,
)

/** An offer to help. Ids are in ui/volunteer/VolunteerQuestions.kt; blank means not answered. */
data class VolunteerOffer(
    val ways: List<String> = emptyList(),
    /** Their own way to help, when none of ours fits. */
    val note: String = "",
    val age: String = "",
    val occupation: String = "",
    /** Their work, or what a student studies. */
    val job: String = "",
    val gender: String = "",
    val city: String = "",
    val hours: String = "",
    val skills: List<String> = emptyList(),
    val skillsNote: String = "",
)

/** One message in «تواصل معنا». */
data class Message(
    val id: String,
    val fromTeam: Boolean,
    val text: String,
    val topic: MessageTopic?,
    val at: Long,
)

/** What a first message is about. [wire] matches lib/message-topics.ts. */
enum class MessageTopic(val wire: String) { Question("question"), Problem("problem"), Idea("idea") }
