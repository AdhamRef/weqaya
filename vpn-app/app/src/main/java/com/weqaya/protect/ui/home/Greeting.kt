package com.weqaya.protect.ui.home

import androidx.annotation.StringRes
import com.weqaya.protect.R
import java.util.Calendar

/** How the home screen greets, by the time of day: a hello, and a short dhikr that suits it. */
enum class Greeting(@StringRes val hello: Int, @StringRes val dhikr: Int) {
    Morning(R.string.greet_morning, R.string.dhikr_morning),
    Day(R.string.greet_evening, R.string.dhikr_day),
    Evening(R.string.greet_evening, R.string.dhikr_evening),
    Night(R.string.greet_night, R.string.dhikr_night),
    Friday(R.string.greet_friday, R.string.dhikr_friday),
    ;

    companion object {
        fun at(hour: Int, friday: Boolean): Greeting = when {
            hour < 4 || hour >= 22 -> Night
            friday && hour < 17 -> Friday
            hour < 12 -> Morning
            hour < 17 -> Day
            else -> Evening
        }

        fun now(): Greeting = Calendar.getInstance().let {
            at(it.get(Calendar.HOUR_OF_DAY), it.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY)
        }
    }
}
