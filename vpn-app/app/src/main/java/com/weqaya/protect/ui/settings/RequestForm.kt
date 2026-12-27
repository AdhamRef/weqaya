package com.weqaya.protect.ui.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.HourglassTop
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import android.icu.text.SimpleDateFormat
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.ReviewDraft
import com.weqaya.protect.domain.model.ReviewKind
import com.weqaya.protect.domain.model.ReviewRequest
import com.weqaya.protect.domain.model.ReviewStatus
import com.weqaya.protect.domain.model.Reviews
import com.weqaya.protect.ui.components.CheckRow
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.components.TileShape
import com.weqaya.protect.ui.components.fieldColors
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.login.PhoneAnswer
import com.weqaya.protect.ui.login.PhoneCheck
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.ui.theme.Surface
import java.util.Date
import java.util.Locale

/** What the person is asking for. The server knows only stop and delete. */
enum class RequestType(val kind: ReviewKind, val title: Int, val body: Int, val keep: Int) {
    Stop(ReviewKind.Stop, R.string.request_stop_title, R.string.request_stop_body, R.string.settings_stay),

    /** Protection is already off; only the lock against removing the app is left. */
    Uninstall(ReviewKind.Stop, R.string.request_uninstall_title, R.string.request_uninstall_body, R.string.settings_cancel),
    Delete(ReviewKind.Delete, R.string.request_delete_title, R.string.request_delete_body, R.string.delete_keep),
}

/** [key] must match REASONS in the website's lib/review-reasons.ts. */
private data class Reason(val key: String, val label: Int, val tip: Int? = null)

private const val OTHER = "other"
private const val MAX_DETAILS = 500

private val STOP_REASONS = listOf(
    Reason("blocked", R.string.reason_blocked, R.string.reason_blocked_tip),
    Reason("internet", R.string.reason_internet, R.string.reason_internet_tip),
    Reason("phone", R.string.reason_phone, R.string.reason_phone_tip),
    Reason("unneeded", R.string.reason_unneeded),
    Reason(OTHER, R.string.reason_other),
)

private val DELETE_REASONS = listOf(
    Reason("unused", R.string.reason_unused),
    Reason("privacy", R.string.reason_privacy),
    Reason("duplicate", R.string.reason_duplicate),
    Reason("unsuitable", R.string.reason_unsuitable),
    Reason(OTHER, R.string.reason_other),
)

/**
 * Why, in one tap and a few words if they like; then we answer. Deleting the account
 * needs no reason and no answer: Google Play doesn't allow standing in its way.
 */
@Composable
fun RequestForm(
    type: RequestType,
    busy: Boolean,
    error: Int?,
    onSend: (ReviewDraft) -> Unit,
    onCancel: () -> Unit,
    initialReason: String? = null,
    /** Where we can reach them now. Null until it is read. */
    knownPhone: String? = null,
) {
    var reason by rememberSaveable { mutableStateOf(initialReason) }
    var details by rememberSaveable { mutableStateOf("") }
    var uninstall by rememberSaveable { mutableStateOf(false) }
    var help by rememberSaveable { mutableStateOf(false) }
    var phoneAnswer by rememberSaveable(stateSaver = PhoneAnswer.Saver) { mutableStateOf(PhoneAnswer()) }
    val phone = phoneAnswer.knowing(knownPhone)
    val delete = type.kind == ReviewKind.Delete
    val reasons = if (delete) DELETE_REASONS else STOP_REASONS

    SheetTitle(stringResource(type.title), stringResource(type.body))

    Text(stringResource(if (delete) R.string.request_why_optional else R.string.request_why), style = MaterialTheme.typography.titleMedium, color = Brand800)
    Spacer(Modifier.height(10.dp))
    Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        reasons.forEach { r ->
            ReasonRow(stringResource(r.label), selected = r.key == reason) { reason = r.key }
        }
    }

    // Some of these have a fix that keeps the protection. Said once, then their call.
    reasons.firstOrNull { it.key == reason }?.tip?.let {
        Spacer(Modifier.height(12.dp))
        Notice(stringResource(it), Icons.Rounded.Lightbulb)
    }

    Spacer(Modifier.height(16.dp))
    OutlinedTextField(
        value = details,
        onValueChange = { details = it.take(MAX_DETAILS) },
        label = {
            Text(stringResource(if (reason == OTHER && !delete) R.string.request_details_required else R.string.request_details))
        },
        enabled = !busy,
        minLines = 3,
        shape = ControlShape,
        colors = fieldColors(),
        modifier = Modifier.fillMaxWidth(),
    )

    Spacer(Modifier.height(8.dp))
    // On Play the app can always be removed: nothing to ask for.
    if (type == RequestType.Stop && BuildConfig.HARD_LOCK) {
        CheckRow(stringResource(R.string.request_uninstall), uninstall) { uninstall = it }
    }
    CheckRow(stringResource(R.string.request_help), help) { help = it }
    PhoneCheck(phone, !busy, { phoneAnswer = it })

    error?.let {
        Spacer(Modifier.height(8.dp))
        Notice(stringResource(it), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
    }

    Spacer(Modifier.height(16.dp))
    val ready = delete || phone.ready && reason != null && (reason != OTHER || details.trim().length >= 3)
    GradientButton(
        stringResource(if (delete) R.string.request_delete_send else R.string.request_send),
        {
            onSend(
                ReviewDraft(
                    kind = type.kind,
                    reason = reason.orEmpty(),
                    details = details.trim(),
                    wantsUninstall = uninstall || type != RequestType.Stop,
                    wantsHelp = help,
                    // Half a number is no number, and it never holds a deletion back.
                    phone = if (phone.ready) phone.e164 else "",
                ),
            )
        },
        enabled = ready && !busy,
        loading = busy,
    )
    Spacer(Modifier.height(10.dp))
    SecondaryButton(stringResource(type.keep), onCancel)
}

@Composable
private fun ReasonRow(label: String, selected: Boolean, onClick: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .clip(TileShape)
            .background(if (selected) Brand50 else Surface)
            .border(BorderStroke(1.5.dp, if (selected) Brand500 else Ink200), TileShape)
            .selectable(selected, role = Role.RadioButton, onClick = onClick)
            .heightIn(min = 54.dp)
            .padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        RadioButton(selected, onClick = null, colors = RadioButtonDefaults.colors(selectedColor = Brand500))
        Spacer(Modifier.width(12.dp))
        Text(label, style = MaterialTheme.typography.bodyLarge, color = Brand800)
    }
}

/* ── Where a request stands ────────────────────────────────────────── */

/** The answers still worth showing: not put away, and not about a lock put back since. */
fun Reviews.toShow(kind: ReviewKind, dismissed: Set<String>, locked: Boolean): ReviewRequest? = of(kind)?.takeIf {
    when (it.status) {
        ReviewStatus.Pending -> true
        ReviewStatus.Declined -> it.answerKey !in dismissed
        ReviewStatus.Approved -> kind == ReviewKind.Stop && !locked && it.answerKey !in dismissed
    }
}

/** One request: waiting, or our answer. [onCancel] is null where only the answer matters. */
@Composable
fun RequestNotice(
    request: ReviewRequest,
    nativeDns: Boolean,
    onDismiss: () -> Unit,
    onCancel: (() -> Unit)?,
    busy: Boolean = false,
) {
    val delete = request.kind == ReviewKind.Delete
    when (request.status) {
        ReviewStatus.Pending -> Notice(
            title = when {
                request.eraseAt != null -> stringResource(R.string.pending_delete_date, dayName(request.eraseAt))
                delete -> stringResource(R.string.pending_delete_title)
                else -> stringResource(R.string.pending_stop_title)
            },
            text = stringResource(
                when {
                    request.eraseAt != null -> R.string.pending_delete_auto
                    delete -> R.string.pending_delete_body
                    else -> R.string.pending_stop_body
                },
            ),
            icon = Icons.Rounded.HourglassTop,
            tone = NoticeTone.Next,
        ) {
            if (request.reply.isNotBlank()) {
                Reply(request.reply)
                Spacer(Modifier.height(14.dp))
            }
            if (onCancel != null) {
                SecondaryButton(
                    stringResource(if (delete) R.string.pending_delete_cancel else R.string.stop_cancel),
                    onCancel,
                    enabled = !busy,
                )
            } else {
                SecondaryButton(stringResource(R.string.answer_ok), onDismiss)
            }
        }
        ReviewStatus.Declined -> Notice(
            title = stringResource(if (delete) R.string.declined_delete_title else R.string.declined_stop_title),
            text = request.reply,
            icon = Icons.AutoMirrored.Rounded.Chat,
        ) { SecondaryButton(stringResource(R.string.answer_ok), onDismiss) }
        ReviewStatus.Approved -> Notice(
            title = stringResource(R.string.approved_title),
            text = stringResource(if (request.allowUninstall) R.string.approved_uninstall else R.string.approved_stop),
            icon = Icons.Rounded.LockOpen,
            tone = NoticeTone.Good,
        ) {
            if (nativeDns) {
                Text(stringResource(R.string.approved_dns), style = MaterialTheme.typography.bodyMedium, color = Ink700)
                Spacer(Modifier.height(14.dp))
            }
            if (request.reply.isNotBlank()) {
                Reply(request.reply)
                Spacer(Modifier.height(14.dp))
            }
            SecondaryButton(stringResource(R.string.answer_ok), onDismiss)
        }
    }
}

/** «الأحد ٢٧ ديسمبر» */
@Composable
private fun dayName(at: Long): String =
    remember(at) { SimpleDateFormat("EEEE d MMMM", Locale("ar", "EG")).format(Date(at)) }

@Composable
private fun Reply(text: String) {
    Column(Modifier.fillMaxWidth().clip(TileShape).background(Surface).padding(14.dp)) {
        Text(stringResource(R.string.answer_from_us), style = MaterialTheme.typography.labelMedium, color = Ink600)
        Spacer(Modifier.height(2.dp))
        Text(text, style = MaterialTheme.typography.bodyLarge, color = Brand800)
    }
}
