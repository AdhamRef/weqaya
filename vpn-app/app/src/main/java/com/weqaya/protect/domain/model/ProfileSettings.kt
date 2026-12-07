package com.weqaya.protect.domain.model

import kotlinx.serialization.Serializable

/**
 * A NextDNS profile's editable protection settings — the exact shape the web
 * dashboard edits (`EditableSettings` in lib/nextdns-settings.ts) and the mobile
 * API returns. Held whole and sent back whole on save, so sections the app
 * doesn't surface yet (blocklists, natives, custom domains) are preserved rather
 * than wiped.
 *
 * Defaults mirror the server's locked protections: the ones the commitment/
 * relapse-proofing guarantee forces on (safe search, bypass hardening) default
 * to true, so a partial payload can only ever be *more* protective.
 */
@Serializable
data class ProfileSettings(
    val categories: List<String> = emptyList(),
    val services: List<String> = emptyList(),
    val safeSearch: Boolean = true,
    // Off unless asked for: it hides every YouTube comment section.
    val youtubeRestrictedMode: Boolean = false,
    val blockBypass: Boolean = true,
    val security: Map<String, Boolean> = emptyMap(),
    val blocklists: List<String> = emptyList(),
    val natives: List<String> = emptyList(),
    val disguisedTrackers: Boolean = false,
    val allowAffiliate: Boolean = false,
    val denylist: List<String> = emptyList(),
    val allowlist: List<String> = emptyList(),
) {
    fun withCategory(id: String, on: Boolean): ProfileSettings =
        copy(categories = categories.toggle(id, on))

    fun withService(id: String, on: Boolean): ProfileSettings =
        copy(services = services.toggle(id, on))

    /** Read a parental "control" boolean by its API key. */
    fun control(key: String): Boolean = when (key) {
        "safeSearch" -> safeSearch
        "youtubeRestrictedMode" -> youtubeRestrictedMode
        "blockBypass" -> blockBypass
        else -> false
    }

    fun withControl(key: String, on: Boolean): ProfileSettings = when (key) {
        "safeSearch" -> copy(safeSearch = on)
        "youtubeRestrictedMode" -> copy(youtubeRestrictedMode = on)
        "blockBypass" -> copy(blockBypass = on)
        else -> this
    }

    fun withSecurity(id: String, on: Boolean): ProfileSettings =
        copy(security = security.toMutableMap().apply { put(id, on) })

    fun withBlocklist(id: String, on: Boolean): ProfileSettings =
        copy(blocklists = blocklists.toggle(id, on))

    fun withNative(id: String, on: Boolean): ProfileSettings =
        copy(natives = natives.toggle(id, on))

    fun addDenylist(domain: String): ProfileSettings =
        copy(denylist = (denylist + domain).distinct())

    fun removeDenylist(domain: String): ProfileSettings =
        copy(denylist = denylist.filterNot { it == domain })

    fun addAllowlist(domain: String): ProfileSettings =
        copy(allowlist = (allowlist + domain).distinct())

    fun removeAllowlist(domain: String): ProfileSettings =
        copy(allowlist = allowlist.filterNot { it == domain })

    private fun List<String>.toggle(id: String, on: Boolean): List<String> =
        if (on) (this + id).distinct() else this.filterNot { it == id }
}
