# R8 rules for the release build (isMinifyEnabled = true).
#
# The recurring risk with minification is a reflective library that works in
# debug and dies in release, because R8 renamed or stripped a class it reaches
# by name. Retrofit and kotlinx.serialization are both such libraries, and a DNS
# app that fails only in the shipped build is the worst place to discover it.

# ── kotlinx.serialization ───────────────────────────────────────────────
# The compiler plugin generates a synthetic $$serializer for each @Serializable
# type and looks it up reflectively. R8 must keep both the type and its companion.
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**

-keepclassmembers class **.*$Companion {
    kotlinx.serialization.KSerializer serializer(...);
}
-if @kotlinx.serialization.Serializable class **
-keepclassmembers class <1> {
    static <1>$Companion Companion;
}
-keep,includedescriptorclasses class com.weqaya.protect.**$$serializer { *; }
-keepclassmembers class com.weqaya.protect.** {
    *** Companion;
}
-keep @kotlinx.serialization.Serializable class com.weqaya.protect.** { *; }

# ── Retrofit / OkHttp ───────────────────────────────────────────────────
# Retrofit reads the method annotations and the Kotlin suspend Continuation via
# reflection; the generic Response<T> signatures must survive too.
-keepattributes Signature, Exceptions, RuntimeVisibleAnnotations, RuntimeVisibleParameterAnnotations
-keep,allowobfuscation,allowshrinking interface retrofit2.Call
-keep,allowobfuscation,allowshrinking class retrofit2.Response
-keep,allowobfuscation,allowshrinking class kotlin.coroutines.Continuation

# The API interface is called only by reflection, so R8 sees it as unused.
-keep interface com.weqaya.protect.data.remote.WeqayaApi { *; }

-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn org.conscrypt.**

# ── The DTOs ────────────────────────────────────────────────────────────
# Serialized by name over the wire; renaming a field would silently send the
# server keys it doesn't recognise. Keep member names on every request/response.
-keepclassmembers class com.weqaya.protect.data.remote.** { *; }

# ── Hilt / Dagger generate their own rules via the AGP plugin; nothing needed. ─
