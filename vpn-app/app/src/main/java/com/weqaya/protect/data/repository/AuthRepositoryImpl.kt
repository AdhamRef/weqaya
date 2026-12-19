package com.weqaya.protect.data.repository

import com.weqaya.protect.data.local.WeqayaStore
import com.weqaya.protect.data.remote.AccountActionRequest
import com.weqaya.protect.data.remote.DeletionDto
import com.weqaya.protect.data.remote.LoginRequest
import com.weqaya.protect.data.remote.QuestionnaireAnswers
import com.weqaya.protect.data.remote.RegisterRequest
import com.weqaya.protect.data.remote.WeqayaApi
import com.weqaya.protect.data.remote.apiCall
import com.weqaya.protect.domain.Outcome
import com.weqaya.protect.domain.map
import com.weqaya.protect.domain.model.Account
import com.weqaya.protect.domain.model.AccountDeletion
import com.weqaya.protect.domain.model.QuestionnaireResult
import com.weqaya.protect.domain.repository.AuthRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AuthRepositoryImpl @Inject constructor(
    private val api: WeqayaApi,
    private val store: WeqayaStore,
    private val json: Json,
) : AuthRepository {

    override val isSignedIn: Flow<Boolean> = store.token.map { it != null }

    override val account: Flow<Account?> = store.account

    override suspend fun login(phone: String, password: String): Outcome<Account> {
        val result = apiCall(json) { api.login(LoginRequest(phone = phone, password = password)) }
        return when (result) {
            is Outcome.Ok -> {
                val account = result.value.user.let { Account(it.id, it.name, it.phone) }
                store.saveSession(result.value.token, account)
                Outcome.Ok(account)
            }
            // A 401 here means "wrong password", not "session expired" — so it
            // must not be treated as the sign-out trigger the way it is
            // everywhere else. Remap it to something the login screen can show.
            is Outcome.Failure.Auth ->
                Outcome.Failure.Api("invalid_credentials", "")
            is Outcome.Failure -> result
        }
    }

    override suspend fun register(
        name: String,
        phone: String,
        password: String,
        answers: QuestionnaireResult,
    ): Outcome<Account> {
        val result = apiCall(json) {
            api.register(
                RegisterRequest(
                    name = name,
                    phone = phone,
                    password = password,
                    answers = QuestionnaireAnswers(
                        audience = answers.audience,
                        block = answers.block,
                        devices = answers.devices,
                        apps = answers.apps,
                        safeSearch = answers.safeSearch,
                        blockBypass = answers.blockBypass,
                        denylist = answers.denylist,
                        beneficiaryCount = answers.beneficiaryCount,
                    ),
                ),
            )
        }
        return when (result) {
            is Outcome.Ok -> {
                val account = result.value.user.let { Account(it.id, it.name, it.phone) }
                store.saveSession(result.value.token, account)
                Outcome.Ok(account)
            }
            is Outcome.Failure -> result
        }
    }

    override suspend fun signOut() {
        store.clearSession()
    }

    override suspend fun deletionStatus(): Outcome<AccountDeletion?> =
        apiCall(json) { api.accountStatus() }.map { it.deletion?.toDomain() }

    override suspend fun requestDeletion(): Outcome<AccountDeletion?> =
        apiCall(json) { api.accountAction(AccountActionRequest("delete")) }.map { it.deletion?.toDomain() }

    override suspend fun cancelDeletion(): Outcome<Unit> =
        apiCall(json) { api.accountAction(AccountActionRequest("cancel")) }.map { }

    private fun DeletionDto.toDomain() = AccountDeletion(dueAt = dueAtMs, due = due)
}
