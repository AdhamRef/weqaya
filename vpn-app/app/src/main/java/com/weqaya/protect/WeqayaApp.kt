package com.weqaya.protect

import android.app.Application
import androidx.hilt.work.HiltWorkerFactory
import androidx.work.Configuration
import com.weqaya.protect.vpn.CrashRecorder
import com.weqaya.protect.vpn.Notifications
import com.weqaya.protect.vpn.VpnLog
import dagger.hilt.android.HiltAndroidApp
import javax.inject.Inject

@HiltAndroidApp
class WeqayaApp : Application(), Configuration.Provider {

    @Inject lateinit var workerFactory: HiltWorkerFactory
    @Inject lateinit var notifications: Notifications
    @Inject lateinit var crashRecorder: CrashRecorder

    /**
     * WorkManager is initialised on demand (its default initialiser is removed in
     * the manifest) so Hilt can inject into [com.weqaya.protect.vpn.WatchdogWorker].
     */
    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder()
            .setWorkerFactory(workerFactory)
            .build()

    override fun onCreate() {
        super.onCreate()

        // First thing, before anything that could itself fail: from here on, a
        // fatal exception leaves a readable trace behind instead of just an app
        // that vanished.
        crashRecorder.install()

        // Channels must exist before any notification is posted — including the
        // foreground one the VPN service posts the moment it starts, which can
        // happen from a boot broadcast without any UI ever being shown.
        //
        // Guarded: a few OEM notification managers throw from channel creation,
        // and taking the whole app down at launch over a notification channel
        // would be the worst possible trade. The service re-attempts this before
        // it posts, so a transient failure here costs nothing.
        runCatching { notifications.ensureChannels() }
            .onFailure { VpnLog.e("could not create notification channels", it) }
    }
}
