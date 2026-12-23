package com.weqaya.protect.ui.questionnaire

import org.junit.Assert.assertEquals
import org.junit.Test

class AudienceOptionsTest {
    @Test fun `protection is for you and your home only`() =
        assertEquals(listOf("self", "child", "teen", "family"), AUDIENCE_OPTIONS.map { it.value })

    @Test fun `everyone is asked the same questions`() = AUDIENCE_OPTIONS.forEach {
        assertEquals(Phase.entries, QuestionnaireUiState(audience = it.value, block = setOf(LOCKED_BLOCK)).phases)
    }
}
