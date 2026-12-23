package com.weqaya.protect.guard

import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.domain.model.BlockItem
import com.weqaya.protect.domain.model.PendingOff
import com.weqaya.protect.domain.model.ProfileSettings
import com.weqaya.protect.domain.model.blocks
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Switching a single block off while protection is locked.
 *
 * Adding a block is instant; taking one away waits, or the lock could be emptied one
 * switch at a time: ask, wait on the server's clock, then confirm. Nothing
 * switches itself off when the time is up.
 */
@Singleton
class BlockRelease @Inject constructor(private val store: WeqayaStore) {

    companion object {
        /** Long enough to outlast an urge. */
        const val WAIT_MS = 72L * 60 * 60 * 1000
    }

    sealed interface Check {
        data object Done : Check
        data object NoInternet : Check
        data class TooEarly(val remainingMs: Long) : Check
        data object NotRequested : Check
    }

    /** Replaced in tests. */
    internal var clock: suspend () -> Long? = { ServerClock.now() }

    /** True once protection has been on and until a full release. */
    val active: Flow<Boolean> = store.blocksLocked

    val pending: Flow<List<PendingOff>> = store.pendingOff

    /** @return false when the server's clock couldn't be read. */
    suspend fun request(profileId: String, item: BlockItem): Boolean {
        val now = clock() ?: return false
        store.editPendingOff { list ->
            // Asking twice keeps the first request rather than restarting its wait.
            if (list.any { it.profileId == profileId && it.item == item }) list
            else list + PendingOff(profileId, item, now)
        }
        return true
    }

    suspend fun cancel(profileId: String, item: BlockItem) =
        store.editPendingOff { list -> list.filterNot { it.profileId == profileId && it.item == item } }

    /** Whether [item] may be switched off now. */
    suspend fun check(profileId: String, item: BlockItem): Check {
        val request = pending.first().firstOrNull { it.profileId == profileId && it.item == item }
            ?: return Check.NotRequested
        val now = clock() ?: return Check.NoInternet
        val remaining = request.requestedAt + WAIT_MS - now
        return if (remaining > 0) Check.TooEarly(remaining) else Check.Done
    }

    /**
     * Forget requests for blocks that are already off (changed on the website), so
     * an old one can't be used to skip the wait if the block is added again.
     */
    suspend fun prune(profileId: String, saved: ProfileSettings) =
        store.editPendingOff { list -> list.filter { it.profileId != profileId || saved.blocks(it.item) } }
}
