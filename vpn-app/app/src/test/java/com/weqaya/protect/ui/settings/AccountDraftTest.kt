package com.weqaya.protect.ui.settings

import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountEdit
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AccountDraftTest {
    private val account = Account("1", "أحمد", "+201001234567")
    private val draft = AccountDraft.of(account)

    @Test fun `opening it changes nothing`() {
        assertFalse(draft.changed(account))
        assertFalse(draft.ready(account))
        // However oddly an old number was stored, it isn't taken for a new one.
        val old = account.copy(phone = "01001234567")
        assertFalse(AccountDraft.of(old).changed(old))
    }

    @Test fun `a new name needs no password`() {
        val d = draft.copy(name = " أحمد علي ")
        assertTrue(d.ready(account))
        assertEquals(AccountEdit("أحمد علي", "+201001234567"), d.toEdit(account))
        assertFalse(draft.copy(name = "أ").ready(account))
    }

    @Test fun `a new number needs the password`() {
        val d = draft.copy(countryCode = "SY", national = "944123456")
        assertTrue(d.needsPassword(account))
        assertFalse(d.ready(account))
        assertEquals(AccountEdit("أحمد", "+963944123456", null, "secret"), d.copy(current = "secret").also { assertTrue(it.ready(account)) }.toEdit(account))
        assertFalse(d.copy(national = "944", current = "secret").ready(account))
    }

    @Test fun `a new password needs the old one, and eight letters`() {
        val d = draft.copy(changePassword = true, current = "secret")
        assertFalse(d.copy(password = "1234567").ready(account))
        assertTrue(d.copy(password = "12345678").ready(account))
        assertFalse(d.copy(password = "12345678", current = "").ready(account))
        // Typed, then unticked: it isn't sent.
        assertEquals(null, d.copy(password = "12345678", changePassword = false).toEdit(account).newPassword)
    }
}
