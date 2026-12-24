package com.weqaya.protect.vpn

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.Uri
import android.os.Build
import android.system.OsConstants
import androidx.annotation.RequiresApi
import com.weqaya.protect.vpn.PauseRules.Asker
import java.net.InetSocketAddress

/**
 * Which kind of app sent a lookup. Asked only for the rare name that could lead to
 * «وقفة», never for ordinary ones, and the answer is not kept.
 */
class AskingApp(private val context: Context) {

    /** Never throws: not knowing is an answer too. */
    fun of(query: IpPacket.Udp): Asker {
        // Android tells the active VPN app who owns a connection, from version 10.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return Asker.Unknown
        return runCatching { ownerOf(query) }.getOrDefault(Asker.Unknown)
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun ownerOf(query: IpPacket.Udp): Asker {
        val uid = context.getSystemService(ConnectivityManager::class.java).getConnectionOwnerUid(
            OsConstants.IPPROTO_UDP,
            InetSocketAddress(query.sourceIp, query.sourcePort),
            InetSocketAddress(query.destIp, query.destPort),
        )
        // The system's own resolver may have asked on an app's behalf: that says nothing.
        if (uid < 0 || uid % USER_RANGE < FIRST_APP) return Asker.Unknown
        val browsers = browsers()
        return when {
            browsers.isEmpty() -> Asker.Unknown
            uid in browsers -> Asker.Browser
            else -> Asker.OtherApp
        }
    }

    /** Apps that open any web address. The manifest's `<queries>` makes them visible to us. */
    @Suppress("DEPRECATION")
    private fun browsers(): Set<Int> = context.packageManager
        .queryIntentActivities(
            Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com")).addCategory(Intent.CATEGORY_BROWSABLE),
            PackageManager.MATCH_ALL,
        )
        .mapTo(HashSet()) { it.activityInfo.applicationInfo.uid }

    private companion object {
        /** Android's uid layout: 100000 for each user of the phone, installed apps from 10000. */
        const val USER_RANGE = 100_000
        const val FIRST_APP = 10_000
    }
}
