package com.weqaya.protect.ui.settings

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountEdit
import com.weqaya.protect.ui.components.CheckRow
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.PasswordField
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.components.fieldColors
import com.weqaya.protect.ui.login.COUNTRIES
import com.weqaya.protect.ui.login.DEFAULT_COUNTRY
import com.weqaya.protect.ui.login.PhoneField
import com.weqaya.protect.ui.login.digitsOnly
import com.weqaya.protect.ui.login.parsePhone
import com.weqaya.protect.ui.login.toE164
import com.weqaya.protect.ui.theme.Ink600

/** What is being typed. Kept apart from the screen so its rules can be tested. */
data class AccountDraft(
    val name: String,
    val countryCode: String,
    val national: String,
    val changePassword: Boolean = false,
    val password: String = "",
    val current: String = "",
) {
    val country get() = COUNTRIES.firstOrNull { it.code == countryCode } ?: DEFAULT_COUNTRY

    /** Compared with how the saved number reads in the same field, however it was first stored. */
    fun moved(account: Account): Boolean = of(account).let { it.country.dial != country.dial || it.national != national }

    /** The number and the password are what guard the account, so they ask who is changing them. */
    fun needsPassword(account: Account): Boolean = changePassword || moved(account)

    fun changed(account: Account): Boolean = name.trim() != account.name || needsPassword(account)

    fun ready(account: Account): Boolean = changed(account) &&
        name.trim().length >= 2 &&
        (!moved(account) || national.length >= 6) &&
        (!changePassword || password.length >= 8) &&
        (!needsPassword(account) || current.isNotEmpty())

    fun toEdit(account: Account) = AccountEdit(
        name = name.trim(),
        phone = if (moved(account)) toE164(country.dial, national) else account.phone,
        newPassword = password.takeIf { changePassword },
        currentPassword = current.takeIf { needsPassword(account) },
    )

    companion object {
        fun of(account: Account): AccountDraft {
            val (country, national) = parsePhone(account.phone)
            return AccountDraft(account.name, country.code, national)
        }
    }
}

/** «بياناتك»: their name, number and password. */
@Composable
fun EditAccountForm(
    account: Account,
    busy: Boolean,
    error: Int?,
    onSave: (AccountEdit) -> Unit,
    onForgot: () -> Unit,
    onCancel: () -> Unit,
    initial: AccountDraft = AccountDraft.of(account),
) {
    // Passwords are never written to the saved state; the rest survives a rotation.
    var name by rememberSaveable { mutableStateOf(initial.name) }
    var country by rememberSaveable { mutableStateOf(initial.countryCode) }
    var national by rememberSaveable { mutableStateOf(initial.national) }
    var changePassword by rememberSaveable { mutableStateOf(initial.changePassword) }
    var password by remember { mutableStateOf(initial.password) }
    var current by remember { mutableStateOf(initial.current) }
    var visible by remember { mutableStateOf(false) }
    val draft = AccountDraft(name, country, national, changePassword, password, current)
    val save = { if (!busy && draft.ready(account)) onSave(draft.toEdit(account)) }

    SheetTitle(stringResource(R.string.account_edit_title), stringResource(R.string.account_edit_body))
    OutlinedTextField(
        value = name,
        onValueChange = { name = it.take(80) },
        label = { Text(stringResource(R.string.q_name_label)) },
        singleLine = true,
        enabled = !busy,
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Next),
        shape = ControlShape,
        colors = fieldColors(),
        modifier = Modifier.fillMaxWidth(),
    )
    Spacer(Modifier.height(12.dp))
    PhoneField(
        country = draft.country,
        national = national,
        onCountryChange = { country = it.code },
        onNationalChange = { national = digitsOnly(it).trimStart('0').take(14) },
        enabled = !busy,
        isError = false,
    )
    Spacer(Modifier.height(4.dp))
    CheckRow(stringResource(R.string.account_change_password), changePassword, !busy) { changePassword = it }
    if (changePassword) {
        PasswordField(
            value = password,
            onValueChange = { password = it },
            visible = visible,
            onToggleVisible = { visible = !visible },
            enabled = !busy,
            onDone = save,
            hint = stringResource(R.string.account_new_password_hint),
            label = R.string.account_new_password,
        )
    }
    if (draft.needsPassword(account)) {
        Spacer(Modifier.height(8.dp))
        PasswordField(
            value = current,
            onValueChange = { current = it },
            visible = visible,
            onToggleVisible = { visible = !visible },
            enabled = !busy,
            onDone = save,
            isError = error == R.string.account_wrong_password,
            hint = stringResource(R.string.account_current_password_hint),
            label = R.string.account_current_password,
        )
        QuietButton(stringResource(R.string.account_forgot), onForgot, enabled = !busy, color = Ink600)
    }
    error?.let {
        Spacer(Modifier.height(8.dp))
        Notice(stringResource(it), Icons.Rounded.ErrorOutline, tone = NoticeTone.Bad)
    }
    Spacer(Modifier.height(16.dp))
    GradientButton(stringResource(R.string.account_save), save, enabled = !busy && draft.ready(account), loading = busy)
    Spacer(Modifier.height(10.dp))
    SecondaryButton(stringResource(R.string.settings_cancel), onCancel)
}
