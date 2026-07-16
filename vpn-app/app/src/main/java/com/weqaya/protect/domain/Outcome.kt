package com.weqaya.protect.domain

/**
 * The result of anything that talks to the network.
 *
 * Named `Outcome` to stay out of the way of kotlin.Result, and modelled as a
 * closed set of *failures the UI must react to differently* rather than a
 * generic exception:
 *
 *  - [Failure.Auth] must sign the user out — nothing else should.
 *  - [Failure.Network] is the one worth offering a retry for.
 *  - [Failure.Server] and [Failure.Unknown] are apologies, not retries.
 *
 * Exceptions never cross out of the data layer, so a ViewModel can't forget to
 * catch one and take down the process.
 */
sealed interface Outcome<out T> {
    data class Ok<T>(val value: T) : Outcome<T>

    sealed interface Failure : Outcome<Nothing> {
        /** 401 — the token is gone or expired. The only sign-out trigger. */
        data object Auth : Failure

        /** Offline, DNS failure, timeout, or a pinning rejection. Retryable. */
        data object Network : Failure

        /** 5xx / 503. Ours to fix; the user can only wait. */
        data object Server : Failure

        /** A `code` from the API the app has no specific handling for. */
        data class Api(val code: String, val message: String) : Failure

        data object Unknown : Failure
    }
}

inline fun <T, R> Outcome<T>.map(transform: (T) -> R): Outcome<R> = when (this) {
    is Outcome.Ok -> Outcome.Ok(transform(value))
    is Outcome.Failure -> this
}

fun <T> Outcome<T>.getOrNull(): T? = (this as? Outcome.Ok)?.value
