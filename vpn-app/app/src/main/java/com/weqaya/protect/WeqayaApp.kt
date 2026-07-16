package com.weqaya.protect

import android.app.Application
import androidx.hilt.work.HiltWorkerFactory
import androidx.work.Configuration
import com.weqaya.protect.vpn.Notifications
import dagger.hilt.android.HiltAndroidApp
import javax.inject.Inject

@HiltAndroidApp
class WeqayaApp : Application(), Configuration.Provider {

    @Inject lateinit var workerFactory: HiltWorkerFactory
    @Inject lateinit var notifications: Notifications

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
        // Channels must exist before any notification is posted — including the
        // foreground one the VPN service posts the moment it starts, which can
        // happen from a boot broadcast without any UI ever being shown.
        notifications.ensureChannels()
    }
}
