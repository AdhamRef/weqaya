package com.weqaya.protect.domain.model

import kotlinx.serialization.Serializable

/** One thing the "الحجب" tab can switch on and off. */
@Serializable
data class BlockItem(val kind: Kind, val id: String) {
    @Serializable
    enum class Kind { Category, App, Control, Security, Site }
}

/** As the server writes it (`BlockKey` in lib/block-wait.ts). */
val BlockItem.key: String get() = "${kind.name.lowercase()}:$id"

/** Null for a kind this version doesn't know. */
fun blockItemOf(key: String): BlockItem? {
    val kind = BlockItem.Kind.entries.firstOrNull { key.startsWith("${it.name.lowercase()}:") } ?: return null
    return BlockItem(kind, key.substringAfter(':'))
}

/** A profile's settings, and what the server says about switching its blocks off. */
data class SavedSettings(
    val settings: ProfileSettings,
    /** Locked for good. */
    val locks: Set<BlockItem> = emptySet(),
    /** In use, on this phone or another: switching a saved block off waits. */
    val held: Boolean = true,
    val waits: List<PendingOff> = emptyList(),
)

/** A request to switch one block off. The server keeps it, and decides when it's over. */
data class PendingOff(
    val item: BlockItem,
    /** By this phone's clock, so for display only. */
    val readyAt: Long,
)

/** The steps of switching a saved block off: ask, keep it after all, or confirm. */
enum class OffStep { Request, Keep, Finish }

/** Where the block stands after a step. */
data class OffResult(
    val off: Boolean,
    val tooEarly: Boolean = false,
    /** Null when the server didn't say. */
    val waits: List<PendingOff>? = null,
)

fun ProfileSettings.blocks(item: BlockItem): Boolean = when (item.kind) {
    BlockItem.Kind.Category -> item.id in categories
    BlockItem.Kind.App -> item.id in services
    BlockItem.Kind.Control -> control(item.id)
    BlockItem.Kind.Security -> security[item.id] == true
    BlockItem.Kind.Site -> item.id in denylist
}

fun ProfileSettings.with(item: BlockItem, on: Boolean): ProfileSettings = when (item.kind) {
    BlockItem.Kind.Category -> withCategory(item.id, on)
    BlockItem.Kind.App -> withService(item.id, on)
    BlockItem.Kind.Control -> withControl(item.id, on)
    BlockItem.Kind.Security -> withSecurity(item.id, on)
    BlockItem.Kind.Site -> if (on) addDenylist(item.id) else removeDenylist(item.id)
}

/** These settings, plus every block [saved] has that they lost: only stricter. */
fun ProfileSettings.keepingBlocksOf(saved: ProfileSettings): ProfileSettings = copy(
    categories = (categories + saved.categories).distinct(),
    services = (services + saved.services).distinct(),
    safeSearch = safeSearch || saved.safeSearch,
    youtubeRestrictedMode = youtubeRestrictedMode || saved.youtubeRestrictedMode,
    blockBypass = blockBypass || saved.blockBypass,
    security = security + saved.security.filterValues { it },
    denylist = (denylist + saved.denylist).distinct(),
)
