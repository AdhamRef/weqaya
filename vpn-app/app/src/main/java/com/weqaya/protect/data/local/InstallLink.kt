package com.weqaya.protect.data.local

/** The links we make in the dashboard: `weekaya.com/r/<code>`. The same rule as lib/marketing.ts. */
private val CODE = Regex("[a-z0-9][a-z0-9-]{1,39}")

/**
 * Which of our links is in Google Play's install referrer, as in
 * `utm_source=ahmed&utm_medium=influencer&utm_campaign=ahmed`. Null for anyone who found
 * the app on their own, and for referrers that aren't ours.
 */
fun linkIn(referrer: String?): String? = referrer.orEmpty().split('&')
    .firstOrNull { it.startsWith("utm_campaign=") }
    ?.removePrefix("utm_campaign=")
    ?.takeIf(CODE::matches)
