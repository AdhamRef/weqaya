package com.weqaya.protect.data

import android.app.Application
import androidx.test.core.app.ApplicationProvider
import com.weqaya.protect.data.local.SecureStore
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.DeviceRequest
import com.weqaya.protect.data.remote.HeartbeatRequest
import com.weqaya.protect.data.remote.HeartbeatResponse
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.repository.DeviceRepositoryImpl
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import retrofit2.Response
import java.io.IOException
import java.lang.reflect.InvocationHandler
import java.lang.reflect.Proxy

/** What someone tried during setup reaches the team, once, however bad the network is. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [32], application = Application::class)
class JourneySendTest {
    private val sent = mutableListOf<List<String>>()
    private var online = true

    private val api = Proxy.newProxyInstance(
        javaClass.classLoader,
        arrayOf(WeqayaApi::class.java),
        InvocationHandler { _, method, args ->
            if (!online) throw IOException("test: offline")
            when (val body = args?.firstOrNull()) {
                is DeviceRequest -> { sent += body.events.map { "${it.kind}:${it.detail}" }; Response.success(Unit) }
                is HeartbeatRequest -> { sent += body.events.map { "${it.kind}:${it.detail}" }; Response.success(HeartbeatResponse()) }
                else -> error(method.name)
            }
        },
    ) as WeqayaApi

    private val app: Application = ApplicationProvider.getApplicationContext()
    private val store = WeqayaStore(app, SecureStore(), Json)
    private val devices = DeviceRepositoryImpl(app, api, store, Json)

    @Test fun `kept while offline, sent once, and gone after signing out`() = runBlocking {
        store.clearSession()
        devices.note("opened", "admin")
        online = false
        devices.note("missed", "admin")
        devices.note("declined")
        assertEquals(2, store.journey().size)
        online = true
        devices.sendHeartbeat("abc123", vpnRunning = true, openSteps = emptyList())
        devices.introduce()
        assertEquals(listOf(listOf("opened:admin"), listOf("missed:admin", "declined:"), emptyList()), sent)

        online = false
        repeat(60) { devices.note("opened", "battery") }
        assertEquals(40, store.journey().size)
        store.clearSession()
        assertEquals(0, store.journey().size)
    }
}
