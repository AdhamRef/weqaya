package com.weqaya.protect.data.repository

import com.weqaya.protect.data.remote.HomeMarkBody
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.remote.apiCall
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.map
import com.weqaya.protect.domain.model.HomeDevice
import com.weqaya.protect.domain.model.HomeMark
import com.weqaya.protect.domain.repository.HomeDeviceRepository
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class HomeDeviceRepositoryImpl @Inject constructor(
    private val api: WeqayaApi,
    private val json: Json,
) : HomeDeviceRepository {

    override suspend fun load(nextDnsId: String): Outcome<Map<HomeDevice, HomeMark>> =
        apiCall(json) { api.homeMarks(nextDnsId) }.map { it.marks.known() }

    override suspend fun mark(nextDnsId: String, device: HomeDevice, mark: HomeMark?): Outcome<Unit> =
        apiCall(json) { api.markHomeDevice(nextDnsId, HomeMarkBody(device.key, mark?.key ?: "none")) }.map { }

    /** A device or mark added on the server later is skipped, not a crash. */
    private fun Map<String, String>.known(): Map<HomeDevice, HomeMark> = buildMap {
        HomeDevice.entries.forEach { device ->
            HomeMark.entries.find { it.key == this@known[device.key] }?.let { put(device, it) }
        }
    }
}
