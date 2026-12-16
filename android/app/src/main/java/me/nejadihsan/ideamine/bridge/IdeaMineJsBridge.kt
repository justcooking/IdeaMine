package me.nejadihsan.ideamine.bridge

import android.content.Context
import android.webkit.JavascriptInterface
import me.nejadihsan.ideamine.BuildConfig
import me.nejadihsan.ideamine.data.IdeaMineDatabase
import me.nejadihsan.ideamine.data.VaultSessionStore
import me.nejadihsan.ideamine.security.BiometricLockHelper
import me.nejadihsan.ideamine.sync.IdeaSyncWorker

class IdeaMineJsBridge(
    private val context: Context,
    private val sessionStore: VaultSessionStore,
    private val database: IdeaMineDatabase
) {
    @JavascriptInterface
    fun syncAuth(accessToken: String, refreshToken: String, userId: String) {
        if (accessToken.isBlank() || userId.isBlank()) return
        sessionStore.saveSession(accessToken, refreshToken, userId)
        IdeaSyncWorker.enqueue(context)
    }

    @JavascriptInterface
    fun clearAuth() {
        sessionStore.clearSession()
    }

    @JavascriptInterface
    fun isBiometricAvailable(): Boolean {
        return BiometricLockHelper.isAvailable(context)
    }

    @JavascriptInterface
    fun isBiometricLockEnabled(): Boolean {
        return sessionStore.biometricLockEnabled
    }

    @JavascriptInterface
    fun setBiometricLockEnabled(enabled: Boolean) {
        sessionStore.biometricLockEnabled = enabled
    }

    @JavascriptInterface
    fun getPendingSyncCount(): Int {
        return database.pendingIdeaDao().countSync()
    }

    @JavascriptInterface
    fun triggerSync() {
        IdeaSyncWorker.enqueue(context)
    }

    @JavascriptInterface
    fun getAppVersion(): String {
        return BuildConfig.VERSION_NAME
    }

    @JavascriptInterface
    fun getAppVersionCode(): Int {
        return BuildConfig.VERSION_CODE
    }
}
