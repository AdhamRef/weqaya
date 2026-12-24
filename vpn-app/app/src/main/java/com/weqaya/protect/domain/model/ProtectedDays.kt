package com.weqaya.protect.domain.model

import kotlinx.serialization.Serializable

/** Days on which a protection really ran. A stop pauses the count; it never takes from it. */
@Serializable
data class ProtectedDays(val profileId: String, val total: Int, val week: Int)

val MILESTONES = listOf(7, 30, 90)

fun milestoneReached(before: Int, now: Int): Int? = MILESTONES.lastOrNull { it in (before + 1)..now }

/** Once each Friday, while there is still time to read before sunset. */
fun fridayDue(last: Long?, now: Long, friday: Boolean, hour: Int): Boolean =
    friday && hour in 9..15 && (last == null || now - last >= WEEK_MS / 7 || now < last)

private const val WEEK_MS = 7L * 24 * 60 * 60 * 1000

/** Once a week, in the daytime. A clock moved back counts as due, or it could stay silent for good. */
fun weeklyCheckDue(last: Long?, now: Long, hour: Int): Boolean =
    last != null && hour in 9..21 && (now - last >= WEEK_MS || now < last)
