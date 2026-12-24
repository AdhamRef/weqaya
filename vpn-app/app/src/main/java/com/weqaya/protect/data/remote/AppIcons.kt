package com.weqaya.protect.data.remote

import android.content.Context
import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.weqaya.protect.BuildConfig
import com.weqaya.protect.ui.components.AppLogos
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cache
import okhttp3.CacheControl
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.IOException
import java.util.concurrent.ConcurrentHashMap
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The apps' real logos, from our own site (app/api/app-icon). Not bundled: they belong to
 * their owners and change. Kept on the phone after the first time.
 */
@Singleton
class AppIcons @Inject constructor(
    @ApplicationContext context: Context,
    client: OkHttpClient,
) : AppLogos {
    private val http by lazy {
        client.newBuilder()
            // Public pictures: no account goes with them.
            .apply { interceptors().clear() }
            .cache(Cache(File(context.cacheDir, "app_icons"), 4L * 1024 * 1024))
            .build()
    }
    private val memory = ConcurrentHashMap<String, ImageBitmap>()

    override fun ready(id: String): ImageBitmap? = memory[id]

    override suspend fun load(id: String): ImageBitmap? = memory[id] ?: withContext(Dispatchers.IO) {
        val request = Request.Builder().url("${BuildConfig.BASE_URL}api/app-icon/$id").build()
        val image = fetch(request)
            // Offline: an old copy is still the right logo.
            ?: fetch(request.newBuilder().cacheControl(CacheControl.FORCE_CACHE).build())
        image?.also { memory[id] = it }
    }

    private fun fetch(request: Request): ImageBitmap? = try {
        http.newCall(request).execute().use { response ->
            val bytes = if (response.isSuccessful) response.body?.bytes() else null
            bytes?.let { BitmapFactory.decodeByteArray(it, 0, it.size) }?.asImageBitmap()
        }
    } catch (e: IOException) {
        null
    }
}
