package com.weqaya.protect

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * Android compiles patterns with ICU, which throws on a bare `{` or `}` that the
 * JVM running these tests accepts. That difference once closed the app, tunnel
 * included, every time the devices tab opened — so no pattern may contain one.
 */
class RegexSafetyTest {
    private val pattern = Regex("""Regex\(\s*(?:\"\"\"(.*?)\"\"\"|"((?:\\.|[^"\\])*)")""", RegexOption.DOT_MATCHES_ALL)

    private fun bareBrace(p: String): Boolean = p
        .replace(Regex("""\\[pPxN]\{[^\}]*\}"""), "")
        .replace(Regex("""\\."""), "")
        .replace(Regex("""\{\d+(,\d*)?\}"""), "")
        .any { it == '{' || it == '}' }

    @Test fun noPatternAndroidWouldReject() {
        val found = File("src/main/java").walk().filter { it.extension == "kt" }.flatMap { file ->
            pattern.findAll(file.readText()).map { m ->
                file.name to m.groups[1]?.value.orEmpty().ifEmpty { m.groupValues[2].replace("\\\\", "\\") }
            }
        }.toList()
        assertTrue("the scan found no patterns at all", found.size >= 5)
        assertEquals(emptyList<Any>(), found.filter { bareBrace(it.second) })
    }

    @Test fun catchesTheOneThatCrashed() {
        assertTrue(bareBrace("""\[\[([^\]]+)]]|\{\{([^}]+)}}"""))
    }
}
