package com.weqaya.protect.ui.home

import android.os.Build
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.TouchApp
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.weqaya.protect.R
import com.weqaya.protect.ui.components.Notice
import com.weqaya.protect.ui.components.NoticeTone
import com.weqaya.protect.ui.components.QuietButton
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.setup.CopyValues
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink700
import com.weqaya.protect.vpn.VpnRefusal

/**
 * Android didn't let protection start. Stays on the page, unlike a toast, and says what
 * will really help: "try again" is only right when they tapped Cancel.
 *
 * The phone's own Private DNS is offered where no VPN app can be the reason. Under
 * another running VPN it could leave the phone without internet.
 */
@Composable
fun RefusalNotice(why: VpnRefusal, dnsHostname: String?, actions: HomeActions) {
    val host = dnsHostname?.takeIf { Build.VERSION.SDK_INT >= Build.VERSION_CODES.P }
    when (why) {
        VpnRefusal.Declined -> Notice(
            title = stringResource(R.string.refused_declined_title),
            text = stringResource(R.string.refused_declined_body),
            icon = Icons.Rounded.TouchApp,
            tone = NoticeTone.Next,
        )

        VpnRefusal.OtherVpn -> Notice(
            title = stringResource(R.string.other_vpn_title),
            text = stringResource(R.string.other_vpn_body),
            icon = Icons.Rounded.ErrorOutline,
            tone = NoticeTone.Next,
        ) {
            SecondaryButton(stringResource(R.string.other_vpn_action), actions.onFixVpn)
            Help(actions)
        }

        VpnRefusal.Closed -> Notice(
            title = stringResource(R.string.refused_closed_title),
            text = stringResource(R.string.refused_closed_body),
            icon = Icons.Rounded.ErrorOutline,
            tone = NoticeTone.Next,
        ) {
            var other by rememberSaveable { mutableStateOf(false) }
            SecondaryButton(stringResource(R.string.other_vpn_action), actions.onFixVpn)
            if (host == null) {
                Help(actions)
            } else if (!other) {
                Spacer(Modifier.height(4.dp))
                QuietButton(stringResource(R.string.refused_closed_other), { other = true }, Modifier.fillMaxWidth())
            } else {
                Spacer(Modifier.height(18.dp))
                PhoneSetting(host, actions)
            }
        }

        VpnRefusal.NotAllowed -> Notice(
            title = stringResource(R.string.refused_not_allowed_title),
            text = stringResource(R.string.refused_not_allowed_body),
            icon = Icons.Rounded.ErrorOutline,
            tone = NoticeTone.Next,
        ) { if (host != null) PhoneSetting(host, actions) else Help(actions) }
    }
}

/** The same blocking, from the phone's own settings. No VPN permission needed. */
@Composable
private fun PhoneSetting(host: String, actions: HomeActions) {
    Column {
        Text(stringResource(R.string.refused_dns_title), style = MaterialTheme.typography.titleMedium, color = Brand800)
        Spacer(Modifier.height(4.dp))
        Text(stringResource(R.string.refused_dns_steps), style = MaterialTheme.typography.bodyMedium, color = Ink700)
        CopyValues("{{host}}", mapOf("host" to host))
        Spacer(Modifier.height(12.dp))
        SecondaryButton(stringResource(R.string.dns_conflict_action), actions.onFixDns)
        Help(actions)
    }
}

@Composable
private fun Help(actions: HomeActions) {
    Spacer(Modifier.height(4.dp))
    QuietButton(stringResource(R.string.refused_help), actions.onBlockedHelp, Modifier.fillMaxWidth())
}
