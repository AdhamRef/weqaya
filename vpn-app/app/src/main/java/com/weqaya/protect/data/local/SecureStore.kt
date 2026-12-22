package com.weqaya.protect.data.local

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.inject.Inject
import javax.inject.Singleton

/**
 * AES-GCM encryption backed by the Android Keystore, used to protect the session
 * token at rest.
 *
 * Why hand-rolled instead of `androidx.security:security-crypto`: that library's
 * only stable release is pinned to Tink and its 1.1.x line has sat in alpha for
 * years, while its 1.0.0 EncryptedSharedPreferences is now deprecated. This is a
 * small, auditable amount of code for the one thing we actually need.
 *
 * The key never leaves the Keystore — on devices with a TEE or StrongBox it is
 * not extractable even from a rooted phone. What that buys us: a stolen backup,
 * or another app that finds a way to read our DataStore file, gets ciphertext.
 *
 * What it does NOT buy us: protection from an attacker with live code execution
 * as our uid, who can simply ask the Keystore to decrypt. That's inherent to
 * keeping the user signed in across restarts without a prompt, which is the
 * right trade for this app — a parent must not have to re-authenticate for
 * protection to survive a reboot.
 */
@Singleton
class SecureStore @Inject constructor() {

    private companion object {
        const val KEY_ALIAS = "weqaya.session.v1"
        const val KEYSTORE = "AndroidKeyStore"
        const val TRANSFORMATION = "AES/GCM/NoPadding"
        const val GCM_TAG_BITS = 128
        const val IV_BYTES = 12
    }

    private val keyStore: KeyStore by lazy { KeyStore.getInstance(KEYSTORE).apply { load(null) } }

    /**
     * Fetch the key, creating it on first use.
     *
     * Not `setUserAuthenticationRequired(true)`: that would make the key unusable
     * whenever the screen is locked, and the heartbeat + auto-reconnect both run
     * with the phone in a pocket.
     */
    private fun key(): SecretKey {
        (keyStore.getEntry(KEY_ALIAS, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }

        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE)
        generator.init(
            KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                // Let the platform pick the IV. A reused IV under GCM is
                // catastrophic (it leaks the auth key), and the Keystore's
                // generator is the one source we can trust not to repeat one.
                .setRandomizedEncryptionRequired(true)
                .build(),
        )
        return generator.generateKey()
    }

    /** @return base64 of `iv || ciphertext||tag`, safe to persist as plain text. */
    fun encrypt(plaintext: String): String {
        val cipher = Cipher.getInstance(TRANSFORMATION)
        cipher.init(Cipher.ENCRYPT_MODE, key())
        val body = cipher.doFinal(plaintext.toByteArray(Charsets.UTF_8))
        val packed = cipher.iv + body
        return Base64.encodeToString(packed, Base64.NO_WRAP)
    }

    /**
     * @return null when the value can't be decrypted — wrong key, tampering, or
     * a Keystore that dropped our key (which really happens: some ROMs clear it
     * when the user changes their lock screen). Callers treat null as "signed
     * out" and recover, rather than crashing on a corrupt blob.
     */
    fun decrypt(encoded: String): String? = runCatching {
        val packed = Base64.decode(encoded, Base64.NO_WRAP)
        if (packed.size <= IV_BYTES) return null
        val cipher = Cipher.getInstance(TRANSFORMATION)
        cipher.init(
            Cipher.DECRYPT_MODE,
            key(),
            GCMParameterSpec(GCM_TAG_BITS, packed, 0, IV_BYTES),
        )
        String(cipher.doFinal(packed, IV_BYTES, packed.size - IV_BYTES), Charsets.UTF_8)
    }.getOrNull()

    /** Drop the key, making every existing ciphertext permanently unreadable. */
    fun destroyKey() {
        runCatching { keyStore.deleteEntry(KEY_ALIAS) }
    }
}
