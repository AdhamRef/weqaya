package com.weqaya.protect.domain.model

import kotlinx.serialization.Serializable

/** One thing the "الحجب" tab can switch on and off. */
@Serializable
data class BlockItem(val kind: Kind, val id: String) {
    @Serializable
    enum class Kind { Category, App, Control, Security, Site }
}

/** A request to switch one block off, waiting out the same period as stopping protection. */
@Serializable
data class PendingOff(
    val profileId: String,
    val item: BlockItem,
    /** Server time, so moving the phone's date can't shorten the wait. */
    val requestedAt: Long,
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
