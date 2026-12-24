package com.weqaya.protect.util

import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View

/** The lightest touch. The phone's own setting decides whether it is felt at all. */
fun View.tick() {
    performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
}

/** Something was done well. */
fun View.cheer() {
    performHapticFeedback(
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.LONG_PRESS,
    )
}
