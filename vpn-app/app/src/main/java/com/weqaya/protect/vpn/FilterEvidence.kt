package com.weqaya.protect.vpn

/**
 * Is filtering really happening? Judged by what reaches the tunnel, not by what
 * a setting says.
 *
 * While another Private DNS is in force the phone sends its lookups there and the
 * tunnel sees almost nothing: only Android's own connectivity checks. While we
 * are the resolver, ordinary names arrive within seconds of anyone using the
 * phone. A handful of different names therefore settles it.
 */
class FilterEvidence(private val now: () -> Long = System::currentTimeMillis) {
    private val names = HashSet<String>()
    private var since = now()

    /** Proven: the phone's lookups are coming through us. */
    @Volatile var filtering = false
        private set

    @Synchronized
    fun reset() {
        names.clear()
        since = now()
        filtering = false
    }

    /** @param query the DNS message that was just answered. */
    fun answered(query: ByteArray) {
        if (filtering) return
        val name = queryName(query) ?: return
        if (SYSTEM_CHECKS.any { name.contains(it) }) return
        synchronized(this) {
            names += name
            if (names.size >= ENOUGH) filtering = true
        }
    }

    /** Long enough up, and still hardly a lookup: something else is answering. */
    @Synchronized
    fun bypassed(): Boolean = !filtering && now() - since >= PATIENCE_MS

    companion object {
        const val ENOUGH = 6
        const val PATIENCE_MS = 3 * 60_000L

        /** Lookups Android makes on its own, even around a strict Private DNS. */
        private val SYSTEM_CHECKS =
            listOf("connectivitycheck", "captiveportal", "conn-service", "generate204", "dnsotls-ds", "www.google.com")

        /** The name being asked about, lower-case, or null if it isn't a plain query. */
        fun queryName(message: ByteArray): String? {
            val out = StringBuilder()
            var i = 12
            while (i < message.size) {
                val length = message[i].toInt() and 0xFF
                if (length == 0) return out.toString().lowercase().ifEmpty { null }
                if (length > 63 || i + length >= message.size) return null
                if (out.isNotEmpty()) out.append('.')
                out.append(String(message, i + 1, length, Charsets.US_ASCII))
                i += length + 1
            }
            return null
        }
    }
}
