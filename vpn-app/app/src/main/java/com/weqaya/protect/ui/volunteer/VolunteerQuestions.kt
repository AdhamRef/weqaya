package com.weqaya.protect.ui.volunteer

import com.weqaya.protect.R

/* What we ask someone who offers to help. The ids are the website's (lib/volunteer-ways.ts). */

/** A range, never a birthday. */
val AGES: List<Pair<String, Int>> = listOf(
    "under18" to R.string.volunteer_age_under18,
    "18-24" to R.string.volunteer_age_18,
    "25-34" to R.string.volunteer_age_25,
    "35-44" to R.string.volunteer_age_35,
    "45plus" to R.string.volunteer_age_45,
)

val OCCUPATIONS: List<Pair<String, Int>> = listOf(
    "student" to R.string.volunteer_student,
    "employee" to R.string.volunteer_employee,
    "freelance" to R.string.volunteer_freelance,
    "home" to R.string.volunteer_home,
    "other" to R.string.volunteer_occupation_other,
)

/** These also say what their work is. */
val WORKING = setOf("employee", "freelance")

val GENDERS: List<Pair<String, Int>> = listOf(
    "man" to R.string.volunteer_man,
    "woman" to R.string.volunteer_woman,
)

val HOURS: List<Pair<String, Int>> = listOf(
    "lt1" to R.string.volunteer_hours_lt1,
    "1-3" to R.string.volunteer_hours_1,
    "4-7" to R.string.volunteer_hours_4,
    "8plus" to R.string.volunteer_hours_8,
)

val SKILLS: List<Pair<String, Int>> = listOf(
    "design" to R.string.volunteer_skill_design,
    "video" to R.string.volunteer_skill_video,
    "photo" to R.string.volunteer_skill_photo,
    "voice" to R.string.volunteer_skill_voice,
    "writing" to R.string.volunteer_skill_writing,
    "social" to R.string.volunteer_skill_social,
    "audience" to R.string.volunteer_skill_audience,
    "marketing" to R.string.volunteer_skill_marketing,
    "speaking" to R.string.volunteer_skill_speaking,
    "dawah" to R.string.volunteer_skill_dawah,
    "counseling" to R.string.volunteer_skill_counseling,
    "teaching" to R.string.volunteer_skill_teaching,
    "coding" to R.string.volunteer_skill_coding,
    "testing" to R.string.volunteer_skill_testing,
    "languages" to R.string.volunteer_skill_languages,
    "organizing" to R.string.volunteer_skill_organizing,
)
