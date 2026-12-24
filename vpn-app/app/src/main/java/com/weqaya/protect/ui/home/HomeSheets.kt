package com.weqaya.protect.ui.home

import com.weqaya.protect.ui.components.SecondaryButton
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.runtime.setValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.getValue
import androidx.compose.material3.Icon
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.Language
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.ControlShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.PillShape
import com.weqaya.protect.ui.components.SheetTitle
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink200
import com.weqaya.protect.ui.theme.Ink50
import com.weqaya.protect.ui.theme.Ink600

/**
 * What the user is about to see, before they see it.
 *
 * Android's VPN dialog is the scariest sentence a normal user meets, and it's
 * where people give up. Showing it first, with the button to press, turns it from
 * a warning into a step. Before it comes the data notice Google Play requires.
 */
@Composable
fun ConsentContent(locks: Boolean, onDecline: () -> Unit, onContinue: () -> Unit) {
    // On its own page: Play wants the data notice apart from everything else, and
    // agreed to by a tap. Closing the sheet agrees to nothing.
    var agreed by rememberSaveable { mutableStateOf(false) }
    if (agreed) VpnPreview(locks, onContinue) else DataNotice(onAgree = { agreed = true }, onDecline)
}

/** What leaves the phone, where to, why, and who sees it. Must match the privacy page. */
@Composable
fun DataNotice(onAgree: () -> Unit, onDecline: () -> Unit) {
    SheetTitle(stringResource(R.string.data_title), stringResource(R.string.data_body))
    DataLine(Icons.Rounded.Language, R.string.data_sites_title, R.string.data_sites_body)
    DataLine(Icons.Rounded.PhoneAndroid, R.string.data_phone_title, R.string.data_phone_body)
    DataLine(Icons.Rounded.VisibilityOff, R.string.data_who_title, R.string.data_who_body)
    Spacer(Modifier.height(8.dp))
    GradientButton(stringResource(R.string.data_agree), onAgree)
    Spacer(Modifier.height(10.dp))
    SecondaryButton(stringResource(R.string.data_decline), onDecline)
}

@Composable
private fun DataLine(icon: ImageVector, title: Int, body: Int) {
    Row(Modifier.fillMaxWidth().padding(bottom = 16.dp)) {
        Icon(icon, contentDescription = null, tint = Brand500, modifier = Modifier.padding(top = 2.dp).size(24.dp))
        Spacer(Modifier.width(14.dp))
        Column {
            Text(stringResource(title), style = MaterialTheme.typography.titleMedium, color = Brand800)
            Spacer(Modifier.height(2.dp))
            Text(stringResource(body), style = MaterialTheme.typography.bodyMedium, color = Ink600)
        }
    }
}

@Composable
fun VpnPreview(locks: Boolean, onContinue: () -> Unit) {
    SheetTitle(stringResource(R.string.consent_title), stringResource(R.string.consent_body))

    // A picture of the system dialog, not a control: hidden from TalkBack.
    Column(
        Modifier
            .fillMaxWidth()
            .clip(ControlShape)
            .background(Ink50)
            .border(BorderStroke(1.dp, Ink200), ControlShape)
            .padding(18.dp)
            .clearAndSetSemantics { },
    ) {
        Text(stringResource(R.string.consent_sample_title), style = MaterialTheme.typography.titleMedium, color = Brand800)
        Spacer(Modifier.height(4.dp))
        // The line that makes people cancel. Better met here, explained.
        Text(stringResource(R.string.consent_sample_body), style = MaterialTheme.typography.bodySmall, color = Ink600)
        Spacer(Modifier.height(14.dp))
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.End),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                stringResource(R.string.consent_sample_cancel),
                style = MaterialTheme.typography.labelMedium,
                color = Ink600,
                modifier = Modifier.padding(horizontal = 14.dp),
            )
            Text(
                stringResource(R.string.consent_sample_ok),
                style = MaterialTheme.typography.labelLarge,
                color = Brand500,
                modifier = Modifier
                    .clip(PillShape)
                    .background(Color.White)
                    .border(BorderStroke(2.dp, Brand500), PillShape)
                    .padding(horizontal = 20.dp, vertical = 6.dp),
            )
        }
    }

    Spacer(Modifier.height(20.dp))
    // Turning it on is also agreeing to the wait. Nobody should learn that later.
    if (locks) {
        Notice(stringResource(R.string.lock_disclosure), Icons.Rounded.Lock)
        Spacer(Modifier.height(18.dp))
    }
    GradientButton(stringResource(R.string.consent_action), onContinue)
}
