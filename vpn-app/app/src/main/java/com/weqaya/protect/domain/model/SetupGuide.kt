package com.weqaya.protect.domain.model

import kotlinx.serialization.Serializable

/**
 * One device's setup tutorial — the same guide the website's activation page
 * shows (lib/guides.ts), served ready to render by
 * `GET /api/mobile/profiles/:id/guides`.
 *
 * The content deliberately lives on the server, not in the app: the steps, the
 * screenshots, and above all the DNS numbers (the profile's own IPv4 pair comes
 * from NextDNS) must match the website exactly, and must be fixable without an
 * app release.
 *
 * Step text is a small template:
 *  - `[[IconName]]` → the icon to look for, inline.
 *  - `{{key}}`      → a tap-to-copy value from [values] (or the literal key).
 */
@Serializable
data class SetupGuide(
    /** windows | mac | android | iphone | tv | router. New kinds may appear before an app update. */
    val device: String,
    val label: String,
    val minutes: Int = 0,
    val intro: String = "",
    val steps: List<SetupStep> = emptyList(),
    val troubleshooting: List<SetupTip> = emptyList(),
    val values: Map<String, String> = emptyMap(),
    /** One of the devices the person picked when they signed up. */
    val chosen: Boolean = false,
)

@Serializable
data class SetupStep(
    val title: String = "",
    val detail: String,
    /** Absolute image URLs, shown stacked in order. */
    val screenshots: List<String> = emptyList(),
)

@Serializable
data class SetupTip(val q: String, val a: String)
