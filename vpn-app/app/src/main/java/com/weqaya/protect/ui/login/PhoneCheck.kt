package com.weqaya.protect.ui.login

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.saveable.Saver
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.CheckRow

/**
 * Where to reach whoever is writing to us: the number we have, or the one they write
 * instead. [known] is blank until it is read, and then nothing is asked.
 */
data class PhoneAnswer(
    val known: String = "",
    /** Ticked: [known] is theirs. */
    val same: Boolean = true,
    val country: Country = DEFAULT_COUNTRY,
    val national: String = "",
) {
    /** Enough digits to be a number, as sign-in counts them. The server cuts at 15. */
    val ready: Boolean get() = same || national.length >= 6 && digitsOnly(e164).length <= 15

    /** What to send. Blank says nothing, and their account's number stands. */
    val e164: String get() = if (same) known else toE164(country.dial, national)

    /** A new number from the account, unless they are already writing another. */
    fun knowing(phone: String?): PhoneAnswer = when {
        phone.isNullOrBlank() || phone == known -> this
        same -> PhoneAnswer(phone, country = parsePhone(phone).first)
        else -> copy(known = phone)
    }

    companion object {
        val Saver = Saver<PhoneAnswer, List<String>>(
            save = { listOf(it.known, it.same.toString(), it.country.code, it.national) },
            restore = { (known, same, code, national) ->
                PhoneAnswer(known, same.toBoolean(), COUNTRIES.firstOrNull { it.code == code } ?: DEFAULT_COUNTRY, national)
            },
        )
    }
}

/** «+20… هو رقمي»: ticked already, and a box for another number when they untick it. */
@Composable
fun PhoneCheck(answer: PhoneAnswer, enabled: Boolean, onChange: (PhoneAnswer) -> Unit, modifier: Modifier = Modifier) {
    if (answer.known.isBlank()) return
    Column(modifier.fillMaxWidth()) {
        CheckRow(
            // Isolated, or the plus sign jumps to the other end of an Arabic line.
            stringResource(R.string.phone_check, "\u2066${answer.known}\u2069"),
            answer.same,
            enabled,
        ) { onChange(answer.copy(same = it)) }
        AnimatedVisibility(!answer.same) {
            Column(Modifier.padding(top = 4.dp)) {
                PhoneField(
                    country = answer.country,
                    national = answer.national,
                    onCountryChange = { onChange(answer.copy(country = it)) },
                    onNationalChange = { onChange(answer.copy(national = digitsOnly(it).trimStart('0').take(14))) },
                    enabled = enabled,
                    isError = false,
                    label = R.string.phone_other,
                )
                Spacer(Modifier.height(10.dp))
            }
        }
    }
}
