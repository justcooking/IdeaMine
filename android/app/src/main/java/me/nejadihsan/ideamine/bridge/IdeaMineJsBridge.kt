package me.nejadihsan.ideamine.bridge

import android.Manifest
import android.content.ContentResolver
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.util.Log
import android.webkit.JavascriptInterface
import android.widget.Toast
import androidx.annotation.RequiresApi
import androidx.core.content.ContextCompat
import kotlinx.coroutines.runBlocking
import me.nejadihsan.ideamine.BuildConfig
import me.nejadihsan.ideamine.data.IdeaMineDatabase
import me.nejadihsan.ideamine.data.VaultSessionStore
import me.nejadihsan.ideamine.security.BiometricLockHelper
import me.nejadihsan.ideamine.sync.IdeaSyncWorker
import me.nejadihsan.ideamine.update.ApkUpdater
import me.nejadihsan.ideamine.update.CheckResult
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.util.Locale

class IdeaMineJsBridge(
    private val context: Context,
    private val sessionStore: VaultSessionStore,
    private val database: IdeaMineDatabase,
    private val onRequestLegacyExport: ((filename: String, content: String, mimeType: String) -> Unit)? = null,
    private val apkUpdater: ApkUpdater? = null,
    private val onStartApkUpdateDownload: (() -> Boolean)? = null
) {
    private val mainHandler = Handler(Looper.getMainLooper())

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

    @JavascriptInterface
    fun exportFile(filename: String, content: String, mimeType: String): Boolean {
        val safeFilename = sanitizeFilename(filename)
        val cleanMimeType = normalizeMimeType(mimeType)

        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            saveAndNotify(safeFilename, content, cleanMimeType)
        } else {
            val hasPermission = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.WRITE_EXTERNAL_STORAGE
            ) == PackageManager.PERMISSION_GRANTED

            if (hasPermission) {
                saveAndNotify(safeFilename, content, cleanMimeType)
            } else {
                val requester = onRequestLegacyExport ?: return false
                mainHandler.post {
                    requester(safeFilename, content, cleanMimeType)
                }
                true
            }
        }
    }

    @JavascriptInterface
    fun checkForApkUpdate(): String {
        val updater = apkUpdater
        val versionName = updater?.getInstalledVersionName() ?: BuildConfig.VERSION_NAME
        val versionCode = updater?.getInstalledVersionCode() ?: BuildConfig.VERSION_CODE.toLong()

        if (updater == null) {
            return JSONObject().apply {
                put("status", "error")
                put("versionName", versionName)
                put("versionCode", versionCode)
                put("message", "Updater unavailable")
            }.toString()
        }

        val result = runBlocking { updater.checkForUpdate(force = true) }
        return JSONObject().apply {
            put("versionName", versionName)
            put("versionCode", versionCode)
            when (result) {
                is CheckResult.UpdateAvailable -> {
                    put("status", "available")
                    put("remoteVersion", result.release.remoteVersion)
                }
                is CheckResult.UpToDate -> {
                    put("status", "latest")
                }
                is CheckResult.Error -> {
                    put("status", "error")
                    put("message", result.message)
                }
                is CheckResult.Skipped -> {
                    put("status", "error")
                    put("message", "Could not check for updates right now")
                }
            }
        }.toString()
    }

    @JavascriptInterface
    fun downloadAndInstallApk(): Boolean {
        return onStartApkUpdateDownload?.invoke() ?: false
    }

    @JavascriptInterface
    fun getApkUpdateState(): String {
        return apkUpdater?.progressToJson()
            ?: JSONObject().put("state", "idle").toString()
    }

    private fun saveAndNotify(filename: String, content: String, mimeType: String): Boolean {
        return try {
            val savedName = saveFileToDownloads(context, filename, content, mimeType)
            mainHandler.post {
                Toast.makeText(
                    context.applicationContext,
                    "Saved to Downloads/$savedName",
                    Toast.LENGTH_LONG
                ).show()
            }
            true
        } catch (e: Exception) {
            Log.e(TAG, "Failed to save export to Downloads", e)
            false
        }
    }

    companion object {
        private const val TAG = "IdeaMineJsBridge"
        private const val FALLBACK_MIME_TYPE = "application/octet-stream"

        fun saveFileToDownloads(
            context: Context,
            filename: String,
            content: String,
            mimeType: String
        ): String {
            val appContext = context.applicationContext
            val safeFilename = sanitizeFilename(filename)
            val cleanMimeType = normalizeMimeType(mimeType)

            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                saveToDownloadsMediaStore(appContext, safeFilename, content, cleanMimeType)
            } else {
                saveToDownloadsLegacy(appContext, safeFilename, content, cleanMimeType)
            }
        }

        fun sanitizeFilename(raw: String): String {
            return raw
                .substringAfterLast('/')
                .substringAfterLast('\\')
                .replace(Regex("[\\r\\n\\u0000:*?\"<>|]"), "_")
                .replace("..", "")
                .trim()
                .ifEmpty { "ideamine-export" }
        }

        fun normalizeMimeType(raw: String): String {
            return raw
                .substringBefore(';')
                .trim()
                .lowercase(Locale.ROOT)
                .ifEmpty { FALLBACK_MIME_TYPE }
        }

        @RequiresApi(Build.VERSION_CODES.Q)
        private fun saveToDownloadsMediaStore(
            context: Context,
            filename: String,
            content: String,
            mimeType: String
        ): String {
            val resolver = context.contentResolver
            val baseValues = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, filename)
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                put(MediaStore.Downloads.IS_PENDING, 1)
            }

            val uri = insertDownloadEntry(resolver, baseValues, mimeType)
                ?: throw IOException("Could not create file in Downloads")

            try {
                resolver.openOutputStream(uri)?.use { stream ->
                    stream.write(content.toByteArray(Charsets.UTF_8))
                    stream.flush()
                } ?: throw IOException("Could not open output stream for Downloads file")

                val finalizeValues = ContentValues().apply {
                    put(MediaStore.Downloads.IS_PENDING, 0)
                }
                resolver.update(uri, finalizeValues, null, null)

                val savedName = resolver.query(
                    uri,
                    arrayOf(MediaStore.Downloads.DISPLAY_NAME),
                    null,
                    null,
                    null
                )?.use { cursor ->
                    if (cursor.moveToFirst()) cursor.getString(0) else null
                }
                return savedName?.takeIf { it.isNotBlank() } ?: filename
            } catch (e: Exception) {
                runCatching { resolver.delete(uri, null, null) }
                throw e
            }
        }

        @RequiresApi(Build.VERSION_CODES.Q)
        private fun insertDownloadEntry(
            resolver: ContentResolver,
            baseValues: ContentValues,
            mimeType: String
        ): Uri? {
            val primaryValues = ContentValues(baseValues).apply {
                put(MediaStore.Downloads.MIME_TYPE, mimeType)
            }
            val primary = runCatching {
                resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, primaryValues)
            }.getOrNull()
            if (primary != null) return primary

            if (mimeType != FALLBACK_MIME_TYPE) {
                val fallbackValues = ContentValues(baseValues).apply {
                    put(MediaStore.Downloads.MIME_TYPE, FALLBACK_MIME_TYPE)
                }
                return resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, fallbackValues)
            }
            return null
        }

        @Suppress("DEPRECATION")
        private fun saveToDownloadsLegacy(
            context: Context,
            filename: String,
            content: String,
            mimeType: String
        ): String {
            val downloadsDir = Environment.getExternalStoragePublicDirectory(
                Environment.DIRECTORY_DOWNLOADS
            )
            if (!downloadsDir.exists() && !downloadsDir.mkdirs()) {
                throw IOException("Could not access Downloads folder")
            }

            val target = resolveUniqueFile(downloadsDir, filename)
            target.writeText(content, Charsets.UTF_8)
            MediaScannerConnection.scanFile(
                context,
                arrayOf(target.absolutePath),
                arrayOf(mimeType),
                null
            )
            return target.name
        }

        private fun resolveUniqueFile(dir: File, filename: String): File {
            val candidate = File(dir, filename)
            if (!candidate.exists()) return candidate

            val dotIndex = filename.lastIndexOf('.')
            val stem = if (dotIndex > 0) filename.substring(0, dotIndex) else filename
            val ext = if (dotIndex > 0) filename.substring(dotIndex) else ""

            var index = 1
            while (index < 1000) {
                val next = File(dir, "$stem ($index)$ext")
                if (!next.exists()) return next
                index++
            }
            return File(dir, "${stem}-${System.currentTimeMillis()}$ext")
        }
    }
}
