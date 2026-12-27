package com.weqaya.protect.data.local

import android.content.Context
import com.android.installreferrer.api.InstallReferrerClient
import com.android.installreferrer.api.InstallReferrerStateListener
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull

/** Google Play keeps the link an app was installed from for 90 days, and tells only that app. */
class InstallSource @Inject constructor(@ApplicationContext private val context: Context) {

    /** Our link's code, or null. Signing up never waits long for it, and never fails because of it. */
    suspend fun link(): String? = withTimeoutOrNull(2_000) {
        suspendCancellableCoroutine { done ->
            val client = InstallReferrerClient.newBuilder(context).build()
            fun finish(referrer: String?) {
                runCatching { client.endConnection() }
                if (done.isActive) done.resume(linkIn(referrer))
            }
            done.invokeOnCancellation { runCatching { client.endConnection() } }
            runCatching {
                client.startConnection(object : InstallReferrerStateListener {
                    override fun onInstallReferrerSetupFinished(code: Int) = finish(
                        if (code != InstallReferrerClient.InstallReferrerResponse.OK) null
                        else runCatching { client.installReferrer.installReferrer }.getOrNull(),
                    )

                    override fun onInstallReferrerServiceDisconnected() = finish(null)
                })
            }.onFailure { finish(null) }
        }
    }
}
