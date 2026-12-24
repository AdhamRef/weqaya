package com.weqaya.protect.di

import com.weqaya.protect.data.repository.AuthRepositoryImpl
import com.weqaya.protect.data.repository.DeviceRepositoryImpl
import com.weqaya.protect.data.repository.HomeDeviceRepositoryImpl
import com.weqaya.protect.data.repository.MessageRepositoryImpl
import com.weqaya.protect.data.repository.ProfileRepositoryImpl
import com.weqaya.protect.data.repository.ReviewRepositoryImpl
import com.weqaya.protect.domain.repository.AuthRepository
import com.weqaya.protect.domain.repository.DeviceRepository
import com.weqaya.protect.domain.repository.HomeDeviceRepository
import com.weqaya.protect.domain.repository.MessageRepository
import com.weqaya.protect.domain.repository.ProfileRepository
import com.weqaya.protect.domain.repository.ReviewRepository
import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

/**
 * Binds the domain's repository contracts to their data-layer implementations.
 *
 * Everything upstream — ViewModels, the VPN service, the watchdog — depends only
 * on the interfaces, so a fake is a one-line swap in a test and the iOS port can
 * reuse the domain layer's shape without dragging Retrofit along.
 */
@Module
@InstallIn(SingletonComponent::class)
abstract class RepositoryModule {

    @Binds
    @Singleton
    abstract fun authRepository(impl: AuthRepositoryImpl): AuthRepository

    @Binds
    @Singleton
    abstract fun profileRepository(impl: ProfileRepositoryImpl): ProfileRepository

    @Binds
    @Singleton
    abstract fun deviceRepository(impl: DeviceRepositoryImpl): DeviceRepository

    @Binds
    @Singleton
    abstract fun homeDeviceRepository(impl: HomeDeviceRepositoryImpl): HomeDeviceRepository

    @Binds
    @Singleton
    abstract fun reviewRepository(impl: ReviewRepositoryImpl): ReviewRepository

    @Binds
    @Singleton
    abstract fun messageRepository(impl: MessageRepositoryImpl): MessageRepository
}
