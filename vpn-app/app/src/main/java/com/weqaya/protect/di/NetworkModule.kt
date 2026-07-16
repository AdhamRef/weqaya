package com.weqaya.protect.di

import com.weqaya.protect.BuildConfig
import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.WeqayaApi
import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import okhttp3.CertificatePinner
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import java.util.concurrent.TimeUnit
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {

    /**
     * SPKI pins for weekaya.com — the two Let's Encrypt / ISRG *root* keys.
     *
     * Why roots, not the leaf: weekaya.com serves a Let's Encrypt certificate,
     * and Let's Encrypt rotates the leaf every ~90 days and load-balances across
     * several intermediates (weekaya's chain currently runs leaf → YR2 → Root YR
     * → ISRG Root X1, verified against Certificate Transparency). Pinning the
     * leaf or a single intermediate would brick the app at the next renewal — a
     * failure that cannot be fixed server-side and takes an app update to undo.
     * The ISRG roots are the one stable point: self-signed, in every Android
     * trust store, and present in OkHttp's built chain for every weekaya cert.
     *
     * BOTH roots are pinned on purpose. Let's Encrypt runs two independent
     * hierarchies — RSA under ISRG Root X1, ECDSA under ISRG Root X2. weekaya
     * uses the RSA chain today, but an ACME client can switch key type on a
     * renewal; pinning only X1 would then lock users out. Pinning both survives
     * that switch. OkHttp passes if ANY pinned key is in the chain, so this is
     * strictly more resilient, and the roots don't expire until 2035 / 2040.
     *
     * These are the real, published ISRG root keys (cross-checked against the
     * JDK trust store and the well-known public values), NOT scraped off this
     * network — which was verified to be un-intercepted via CT logs first.
     *
     * To re-derive a root's pin from its PEM:
     *   openssl x509 -in isrgrootx1.pem -pubkey -noout |
     *     openssl pkey -pubin -outform der |
     *     openssl dgst -sha256 -binary | openssl enc -base64
     */
    private val PINS: List<String> = listOf(
        // ISRG Root X1 (RSA hierarchy) — expires 2035-06-04.
        "sha256/C5+lpZ7tcVwmwQIMcRtPbsQtWLABXhQzejna0wHFr8M=",
        // ISRG Root X2 (ECDSA hierarchy) — expires 2040-09-17.
        "sha256/diGVwiVYbubAI3RW4hB9xU8e/CH2GnkuvVFZE8zmgzI=",
    )

    private const val HOST = "weekaya.com"

    @Provides
    @Singleton
    fun json(): Json = Json {
        // The app must survive the server adding fields — a deploy should never
        // be able to break an installed client.
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    /**
     * Attaches the bearer token.
     *
     * `runBlocking` looks alarming, but this runs on OkHttp's own dispatcher
     * thread (never the main thread) and reads one already-materialised
     * DataStore value. An interceptor cannot suspend, so the alternatives are
     * this or caching the token in a volatile field — which then has to be kept
     * in sync with sign-out and gets stale exactly when it matters.
     */
    @Provides
    @Singleton
    fun authInterceptor(store: WeqayaStore): Interceptor = Interceptor { chain ->
        val request = chain.request()
        // The login call has no token, and must not be delayed by a store read.
        if (request.url.encodedPath.endsWith("/login")) return@Interceptor chain.proceed(request)

        val token = runBlocking { store.tokenNow() }
        val authorized = if (token != null) {
            request.newBuilder().header("Authorization", "Bearer $token").build()
        } else {
            request
        }
        chain.proceed(authorized)
    }

    @Provides
    @Singleton
    fun okHttp(authInterceptor: Interceptor): OkHttpClient {
        val builder = OkHttpClient.Builder()
            .addInterceptor(authInterceptor)
            // Users are on mobile networks that stall rather than fail. Short,
            // explicit timeouts keep the heartbeat from piling up sockets.
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .writeTimeout(20, TimeUnit.SECONDS)
            .retryOnConnectionFailure(true)

        if (BuildConfig.PIN_CERTIFICATES && PINS.isNotEmpty()) {
            val pinner = CertificatePinner.Builder().apply {
                PINS.forEach { add(HOST, it) }
                // Pin the apex too: a bare `add(HOST)` does not cover subdomains.
                PINS.forEach { add("*.$HOST", it) }
            }.build()
            builder.certificatePinner(pinner)
        }

        if (BuildConfig.DEBUG) {
            builder.addInterceptor(
                HttpLoggingInterceptor().apply {
                    // BODY would print the password on login and the bearer token
                    // on every other call, straight into logcat where any app
                    // with READ_LOGS (and every crash reporter) can read it.
                    // BASIC logs method + URL + timing, which is all we need.
                    level = HttpLoggingInterceptor.Level.BASIC
                },
            )
        }

        return builder.build()
    }

    @Provides
    @Singleton
    fun retrofit(client: OkHttpClient, json: Json): Retrofit = Retrofit.Builder()
        .baseUrl(BuildConfig.BASE_URL)
        .client(client)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()

    @Provides
    @Singleton
    fun api(retrofit: Retrofit): WeqayaApi = retrofit.create(WeqayaApi::class.java)
}
