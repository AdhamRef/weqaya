import java.time.Duration
import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.hilt)
    alias(libs.plugins.ksp)
}

// Signing config is loaded from keystore.properties, which is gitignored and
// never committed. Absent (e.g. a fresh checkout, CI without secrets), the
// release build still assembles — just unsigned — instead of failing.
val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) keystorePropsFile.inputStream().use { load(it) }
}

android {
    namespace = "com.weqaya.protect"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.weqaya.protect"
        // 24 (Android 7.0) is where VpnService is dependable and where the
        // vendor ROMs this app exists for (Infinix/Tecno/Redmi/Oppo) actually
        // start. It also gives us TLS 1.3 and a modern SSLEngine.
        minSdk = 24
        // 36: required by Google Play for new apps and updates since 31 Aug 2026.
        // compileSdk stays 35 until the AGP upgrade; Play checks only the target.
        targetSdk = 36
        versionCode = 23
        versionName = "1.12.6"

        // Arabic is the product's first language, not a translation, so the
        // default (unqualified) resources are Arabic and there is no fallback
        // to guard against.
        resourceConfigurations += listOf("ar")
    }

    // Two builds of one app. Google Play forbids using device admin to block
    // uninstalling and keeping people from turning things off, so its build has
    // neither the admin nor the guard, nor their permissions (src/play).
    flavorDimensions += "store"
    productFlavors {
        create("web") {
            dimension = "store"
            isDefault = true
            buildConfigField("boolean", "HARD_LOCK", "true")
        }
        create("play") {
            dimension = "store"
            buildConfigField("boolean", "HARD_LOCK", "false")
        }
    }

    signingConfigs {
        // Only registered when the properties file is present, so a checkout
        // without the keystore doesn't error at configuration time.
        if (keystoreProps.isNotEmpty()) {
            create("release") {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            // Must be the *canonical* host: weekaya.com issues a 308 redirect to
            // www, and OkHttp strips the Authorization header when following a
            // cross-host redirect — so bearer-authed calls (profiles/heartbeat)
            // would 401 even after a successful login. Target www directly.
            buildConfigField("String", "BASE_URL", "\"https://www.weekaya.com/\"")
            // Pinning is off in debug so a proxy (Charles/mitmproxy) can be used
            // to inspect API calls during development. Release always pins.
            buildConfigField("boolean", "PIN_CERTIFICATES", "false")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // Canonical host — see the debug note above.
            buildConfigField("String", "BASE_URL", "\"https://www.weekaya.com/\"")
            buildConfigField("boolean", "PIN_CERTIFICATES", "true")
            // Sign when the keystore is available; otherwise emit the unsigned
            // APK exactly as before.
            signingConfig = signingConfigs.findByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }

    lint {
        // A call older phones don't have crashes them, and no unit test can see it: tests run
        // on the PC's Java. Fatal, so a release can't be built with one.
        fatal += "NewApi"
    }
    testOptions {
        unitTests.isIncludeAndroidResources = true
        // Lets ScreenshotTest read real pixels back from the rendered screens.
        unitTests.all {
            it.systemProperty("robolectric.pixelCopyRenderMode", "hardware")
            // A stuck test fails instead of waiting forever.
            it.timeout.set(Duration.ofMinutes(12))
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.service)
    implementation(libs.androidx.activity.compose)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons)
    implementation(libs.androidx.navigation.compose)
    debugImplementation(libs.androidx.compose.ui.tooling)

    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.hilt.navigation.compose)
    implementation(libs.hilt.work)
    ksp(libs.hilt.work.compiler)
    implementation(libs.androidx.work.runtime)

    implementation(libs.retrofit)
    implementation(libs.retrofit.serialization)
    implementation(libs.okhttp)
    // A regular dependency, not debug-only: NetworkModule references the class
    // unconditionally and only *installs* it under BuildConfig.DEBUG. The
    // interceptor is a few KB and, gated at runtime, emits nothing in release —
    // so no request logging ships. Making it debugImplementation instead breaks
    // the release compile, which is the trap this avoids.
    implementation(libs.okhttp.logging)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.kotlinx.coroutines.android)

    implementation(libs.androidx.datastore.preferences)
    // Which of our links someone came from. Only Google Play can tell.
    "playImplementation"(libs.android.installreferrer)

    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.androidx.junit)
    testImplementation(libs.robolectric)
    // Renders the real screens to PNG on the JVM (see ScreenshotTest).
    testImplementation(platform(libs.androidx.compose.bom))
    testImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}
