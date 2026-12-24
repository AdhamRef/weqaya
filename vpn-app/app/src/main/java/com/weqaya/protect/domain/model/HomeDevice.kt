package com.weqaya.protect.domain.model

/**
 * «احمِ البيت كله»: the devices in a home, router first because one setup covers
 * everything on the home Wi-Fi. The same keys and order as the website's
 * lib/home-devices.ts, which the server checks against.
 */
enum class HomeDevice(
    val key: String,
    /** Kinds of [SetupGuide] that set it up. */
    val guides: List<String>,
) {
    Router("router", listOf("router")),

    /** The one protection began on. The app itself does it, so there's no guide. */
    Phone("phone", emptyList()),
    Phones("phones", listOf("android", "iphone")),
    Computer("computer", listOf("windows", "mac")),
    Tv("tv", listOf("tv")),
}

/** What the person says about a device. Never something we measured. */
enum class HomeMark(val key: String) { Done("done"), Absent("absent") }
