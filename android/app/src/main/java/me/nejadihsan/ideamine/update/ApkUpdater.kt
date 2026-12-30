package me.nejadihsan.ideamine.update

import android.content.Context
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.content.pm.PackageInfoCompat
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import me.nejadihsan.ideamine.BuildConfig
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Locale

sealed class UpdateProgress {
    data object Idle : UpdateProgress()
    data object Checking : UpdateProgress()
    data class Available(
        val remoteVersion: String,
        val versionName: String,
        val versionCode: Long
    ) : UpdateProgress()
    data class UpToDate(
        val versionName: String,
        val versionCode: Long
    ) : UpdateProgress()
    data class CheckFailed(
        val message: String,
        val versionName: String,
        val versionCode: Long
    ) : UpdateProgress()
    data class Downloading(val percent: Int) : UpdateProgress()
    data object Verifying : UpdateProgress()
    data class ReadyToInstall(
        val tag: String,
        val apkPath: String,
        val versionCode: Long
    ) : UpdateProgress()
    data class Failed(val message: String) : UpdateProgress()
}

data class ReleaseInfo(
    val tag: String,
    val remoteVersion: String,
    val assetUrl: String,
    val assetSize: Long,
    val htmlUrl: String,
    val publishedAt: String
)

sealed class CheckResult {
    data class UpdateAvailable(val release: ReleaseInfo) : CheckResult()
    data object UpToDate : CheckResult()
    data class Error(val message: String) : CheckResult()
    data object Skipped : CheckResult()
}

class ApkUpdater(
    context: Context,
    private val store: UpdateStateStore
) {
    private val appContext = context.applicationContext
    private val _progress = MutableStateFlow<UpdateProgress>(UpdateProgress.Idle)
    val progress: StateFlow<UpdateProgress> = _progress.asStateFlow()

    private val lock = Any()
    @Volatile
    private var activeConnection: HttpURLConnection? = null
    private var checkJob: Job? = null
    private var downloadJob: Job? = null

    fun updatesDir(): File = File(appContext.cacheDir, UPDATES_DIR_NAME)

    fun isOnline(): Boolean {
        val cm = appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return false
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    }

    fun getInstalledVersionName(): String = BuildConfig.VERSION_NAME

    fun getInstalledVersionCode(): Long {
        val info = getInstalledPackageInfo() ?: return BuildConfig.VERSION_CODE.toLong()
        return PackageInfoCompat.getLongVersionCode(info)
    }

    fun getCachedReleaseIfNewer(): ReleaseInfo? {
        val tag = store.latestTag ?: return null
        val assetUrl = store.latestAssetUrl ?: return null
        if (!isAllowedReleaseAssetUrl(assetUrl)) return null
        val remoteVersion = normalizeVersion(tag)
        if (compareVersions(remoteVersion, getInstalledVersionName()) <= 0) return null
        return ReleaseInfo(
            tag = tag,
            remoteVersion = remoteVersion,
            assetUrl = assetUrl,
            assetSize = store.latestAssetSize,
            htmlUrl = store.latestHtmlUrl.orEmpty(),
            publishedAt = store.latestPublishedAt.orEmpty()
        )
    }

    fun startCheck(scope: CoroutineScope): Boolean {
        synchronized(lock) {
            val current = _progress.value
            if (current is UpdateProgress.Checking ||
                current is UpdateProgress.Downloading ||
                current is UpdateProgress.Verifying
            ) {
                return false
            }

            _progress.value = UpdateProgress.Checking
            checkJob = scope.launch(Dispatchers.IO) {
                try {
                    val versionName = getInstalledVersionName()
                    val versionCode = getInstalledVersionCode()
                    when (val result = checkForUpdate(force = true)) {
                        is CheckResult.UpdateAvailable -> {
                            _progress.value = UpdateProgress.Available(
                                remoteVersion = result.release.remoteVersion,
                                versionName = versionName,
                                versionCode = versionCode
                            )
                        }
                        is CheckResult.UpToDate -> {
                            _progress.value = UpdateProgress.UpToDate(
                                versionName = versionName,
                                versionCode = versionCode
                            )
                        }
                        is CheckResult.Error -> {
                            _progress.value = UpdateProgress.CheckFailed(
                                message = result.message,
                                versionName = versionName,
                                versionCode = versionCode
                            )
                        }
                        is CheckResult.Skipped -> {
                            _progress.value = UpdateProgress.CheckFailed(
                                message = "Could not check for updates right now",
                                versionName = versionName,
                                versionCode = versionCode
                            )
                        }
                    }
                } finally {
                    synchronized(lock) {
                        checkJob = null
                    }
                }
            }
            return true
        }
    }

    suspend fun checkForUpdate(force: Boolean): CheckResult = withContext(Dispatchers.IO) {
        val now = System.currentTimeMillis()
        cleanupExpiredApks(now)

        if (!isOnline()) {
            return@withContext if (force) {
                CheckResult.Error("Could not check for updates right now")
            } else {
                CheckResult.Skipped
            }
        }

        if (!force && now < store.nextCheckAfter) {
            return@withContext CheckResult.Skipped
        }

        val elapsed = now - store.lastCheckAt
        val minInterval = if (force) EXPLICIT_FLOOR_MS else LAUNCH_CACHE_MS
        if (store.lastCheckAt > 0L && elapsed in 0 until minInterval) {
            val cached = getCachedReleaseIfNewer()
            return@withContext if (cached != null) {
                CheckResult.UpdateAvailable(cached)
            } else {
                CheckResult.UpToDate
            }
        }

        try {
            val conn = (URL(LATEST_RELEASE_API).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = CONNECT_TIMEOUT_MS
                readTimeout = READ_TIMEOUT_MS
                instanceFollowRedirects = true
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
                setRequestProperty("User-Agent", USER_AGENT)
                val cachedEtag = store.etag
                if (!cachedEtag.isNullOrBlank()) {
                    setRequestProperty("If-None-Match", cachedEtag)
                }
            }

            try {
                val code = conn.responseCode
                when (code) {
                    HttpURLConnection.HTTP_NOT_MODIFIED -> {
                        store.lastCheckAt = now
                        val cached = getCachedReleaseIfNewer()
                        return@withContext if (cached != null) {
                            CheckResult.UpdateAvailable(cached)
                        } else {
                            CheckResult.UpToDate
                        }
                    }

                    HttpURLConnection.HTTP_FORBIDDEN, 429 -> {
                        val backoffUntil = computeRateLimitBackoff(conn, now)
                        store.nextCheckAfter = backoffUntil
                        return@withContext if (force) {
                            CheckResult.Error("Could not check for updates right now")
                        } else {
                            CheckResult.Skipped
                        }
                    }

                    in 200..299 -> {
                        val body = conn.inputStream.bufferedReader().use(BufferedReader::readText)
                        val responseEtag = conn.getHeaderField("ETag")?.trim()
                        val parsed = parseRelease(body)
                        if (parsed == null) {
                            // Keep cached release intact on parse failure or unexpected shape
                            return@withContext CheckResult.UpToDate
                        }
                        store.saveRelease(
                            etag = responseEtag ?: store.etag,
                            tag = parsed.tag,
                            assetUrl = parsed.assetUrl,
                            assetSize = parsed.assetSize,
                            htmlUrl = parsed.htmlUrl,
                            publishedAt = parsed.publishedAt,
                            checkedAt = now
                        )
                        val isNewer = compareVersions(
                            parsed.remoteVersion,
                            getInstalledVersionName()
                        ) > 0
                        return@withContext if (isNewer && parsed.assetUrl.isNotBlank()) {
                            CheckResult.UpdateAvailable(parsed)
                        } else {
                            CheckResult.UpToDate
                        }
                    }

                    else -> {
                        return@withContext if (force) {
                            CheckResult.Error("Could not check for updates right now")
                        } else {
                            CheckResult.Skipped
                        }
                    }
                }
            } finally {
                conn.disconnect()
            }
        } catch (e: Exception) {
            Log.w(TAG, "Update check failed", e)
            return@withContext if (force) {
                CheckResult.Error("Could not check for updates right now")
            } else {
                CheckResult.Skipped
            }
        }
    }

    fun startDownload(
        scope: CoroutineScope,
        onReady: ((UpdateProgress.ReadyToInstall) -> Unit)? = null
    ): Boolean {
        synchronized(lock) {
            val current = _progress.value
            if (current is UpdateProgress.Checking ||
                current is UpdateProgress.Downloading ||
                current is UpdateProgress.Verifying
            ) {
                return false
            }
            if (current is UpdateProgress.ReadyToInstall) {
                val existing = File(current.apkPath)
                if (existing.isFile && existing.length() > 0L) {
                    onReady?.invoke(current)
                    return true
                }
            }

            val release = getCachedReleaseIfNewer()
            if (release == null) {
                _progress.value = UpdateProgress.Failed("No update available to download.")
                return false
            }

            // Reuse already downloaded & verified APK if still present
            val targetFile = apkFileForTag(release.tag)
            if (targetFile.isFile && targetFile.length() > 0L) {
                val verified = verifyDownloadedApk(targetFile)
                if (verified is VerifyResult.Valid) {
                    val ready = UpdateProgress.ReadyToInstall(
                        tag = release.tag,
                        apkPath = targetFile.absolutePath,
                        versionCode = verified.versionCode
                    )
                    _progress.value = ready
                    onReady?.invoke(ready)
                    return true
                } else {
                    targetFile.delete()
                }
            }

            _progress.value = UpdateProgress.Downloading(0)
            downloadJob = scope.launch(Dispatchers.IO) {
                runDownloadAndVerify(release, onReady)
            }
            return true
        }
    }

    fun cancelDownload() {
        val jobToCancel: Job?
        val connToClose: HttpURLConnection?
        synchronized(lock) {
            jobToCancel = downloadJob
            downloadJob = null
            connToClose = activeConnection
            activeConnection = null
        }
        runCatching { connToClose?.disconnect() }
        jobToCancel?.cancel()
        cleanupPartFiles()
        _progress.value = UpdateProgress.Idle
    }

    fun cleanupOtherApks(keepPath: String? = null) {
        val dir = updatesDir()
        if (!dir.isDirectory) return
        dir.listFiles()?.forEach { file ->
            if (keepPath != null && file.absolutePath == keepPath) return@forEach
            if (file.name.startsWith("IdeaMine-") &&
                (file.name.endsWith(".apk") || file.name.endsWith(".apk.part"))
            ) {
                file.delete()
            }
        }
    }

    fun progressToJson(): String {
        val obj = JSONObject()
        when (val state = _progress.value) {
            is UpdateProgress.Idle -> obj.put("state", "idle")
            is UpdateProgress.Checking -> obj.put("state", "checking")
            is UpdateProgress.Available -> {
                obj.put("state", "available")
                obj.put("remoteVersion", state.remoteVersion)
                obj.put("versionName", state.versionName)
                obj.put("versionCode", state.versionCode)
            }
            is UpdateProgress.UpToDate -> {
                obj.put("state", "latest")
                obj.put("versionName", state.versionName)
                obj.put("versionCode", state.versionCode)
            }
            is UpdateProgress.CheckFailed -> {
                obj.put("state", "check_error")
                obj.put("message", state.message)
                obj.put("versionName", state.versionName)
                obj.put("versionCode", state.versionCode)
            }
            is UpdateProgress.Downloading -> {
                obj.put("state", "downloading")
                obj.put("percent", state.percent)
            }
            is UpdateProgress.Verifying -> obj.put("state", "verifying")
            is UpdateProgress.ReadyToInstall -> {
                obj.put("state", "ready_to_install")
                obj.put("tag", state.tag)
            }
            is UpdateProgress.Failed -> {
                obj.put("state", "failed")
                obj.put("message", state.message)
            }
        }
        return obj.toString()
    }

    private suspend fun runDownloadAndVerify(
        release: ReleaseInfo,
        onReady: ((UpdateProgress.ReadyToInstall) -> Unit)?
    ) {
        val dir = updatesDir()
        if (!dir.exists() && !dir.mkdirs()) {
            _progress.value = UpdateProgress.Failed("Download failed. Check your connection and try again.")
            return
        }

        val finalFile = apkFileForTag(release.tag)
        val partFile = File(dir, "${finalFile.name}.part")
        if (partFile.exists()) partFile.delete()

        var conn: HttpURLConnection? = null
        try {
            conn = openFollowingRedirects(release.assetUrl)
            activeConnection = conn

            val code = conn.responseCode
            if (code !in 200..299) {
                throw IOException("HTTP $code")
            }

            val expectedLength = conn.contentLengthLong
            if (expectedLength <= 0L) {
                _progress.value = UpdateProgress.Downloading(-1)
            }

            var bytesReadTotal = 0L
            var lastReportedPercent = if (expectedLength > 0L) 0 else -1
            val buffer = ByteArray(DOWNLOAD_BUFFER_SIZE)

            conn.inputStream.use { input ->
                FileOutputStream(partFile).use { output ->
                    while (true) {
                        if (!coroutineContextIsActive()) {
                            throw CancellationException("Download cancelled")
                        }
                        val read = input.read(buffer)
                        if (read == -1) break
                        output.write(buffer, 0, read)
                        bytesReadTotal += read

                        if (expectedLength > 0L) {
                            val pct = ((bytesReadTotal * 100L) / expectedLength)
                                .toInt()
                                .coerceIn(0, 100)
                            if (pct != lastReportedPercent) {
                                lastReportedPercent = pct
                                _progress.value = UpdateProgress.Downloading(pct)
                            }
                        }
                    }
                    output.flush()
                }
            }

            if (expectedLength > 0L && bytesReadTotal != expectedLength) {
                throw IOException("Incomplete download: expected $expectedLength, got $bytesReadTotal")
            }

            if (finalFile.exists()) finalFile.delete()
            if (!partFile.renameTo(finalFile)) {
                throw IOException("Could not finalize downloaded APK")
            }

            _progress.value = UpdateProgress.Verifying

            when (val verified = verifyDownloadedApk(finalFile)) {
                is VerifyResult.Valid -> {
                    val ready = UpdateProgress.ReadyToInstall(
                        tag = release.tag,
                        apkPath = finalFile.absolutePath,
                        versionCode = verified.versionCode
                    )
                    _progress.value = ready
                    onReady?.invoke(ready)
                }

                is VerifyResult.Invalid -> {
                    finalFile.delete()
                    _progress.value = UpdateProgress.Failed(verified.reason)
                }
            }
        } catch (e: CancellationException) {
            partFile.delete()
            _progress.value = UpdateProgress.Idle
            throw e
        } catch (e: Exception) {
            Log.w(TAG, "APK download failed", e)
            partFile.delete()
            _progress.value = UpdateProgress.Failed(
                "Download failed. Check your connection and try again."
            )
        } finally {
            synchronized(lock) {
                if (activeConnection === conn) {
                    activeConnection = null
                }
                downloadJob = null
            }
            runCatching { conn?.disconnect() }
        }
    }

    private suspend fun coroutineContextIsActive(): Boolean =
        kotlin.coroutines.coroutineContext.isActive

    private fun openFollowingRedirects(startUrl: String): HttpURLConnection {
        var currentUrl = startUrl
        var redirects = 0
        while (redirects <= MAX_REDIRECTS) {
            val conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = CONNECT_TIMEOUT_MS
                readTimeout = READ_TIMEOUT_MS
                instanceFollowRedirects = true
                setRequestProperty("User-Agent", USER_AGENT)
                setRequestProperty("Accept", "application/octet-stream")
            }

            val code = conn.responseCode
            if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                code == HttpURLConnection.HTTP_MOVED_TEMP ||
                code == HttpURLConnection.HTTP_SEE_OTHER ||
                code == 307 ||
                code == 308
            ) {
                val location = conn.getHeaderField("Location")
                conn.disconnect()
                if (location.isNullOrBlank()) {
                    throw IOException("Redirect without Location header")
                }
                val resolved = URL(URL(currentUrl), location).toString()
                if (!resolved.startsWith("https://", ignoreCase = true)) {
                    throw IOException("Refusing non-HTTPS redirect")
                }
                currentUrl = resolved
                redirects++
                continue
            }
            return conn
        }
        throw IOException("Too many redirects")
    }

    private sealed class VerifyResult {
        data class Valid(val versionCode: Long) : VerifyResult()
        data class Invalid(val reason: String) : VerifyResult()
    }

    private fun verifyDownloadedApk(apkFile: File): VerifyResult {
        // 1. ZIP magic header (50 4B 03 04)
        val header = ByteArray(4)
        val read = try {
            FileInputStream(apkFile).use { it.read(header) }
        } catch (_: Exception) {
            -1
        }
        if (read != 4 ||
            header[0] != 0x50.toByte() ||
            header[1] != 0x4B.toByte() ||
            header[2] != 0x03.toByte() ||
            header[3] != 0x04.toByte()
        ) {
            return VerifyResult.Invalid("Downloaded file is not a valid Android package.")
        }

        // 2. Package archive info & packageName check
        val archiveInfo = getArchivePackageInfo(apkFile.absolutePath)
            ?: return VerifyResult.Invalid("Downloaded APK could not be parsed.")
        if (archiveInfo.packageName != EXPECTED_PACKAGE_NAME) {
            return VerifyResult.Invalid("Downloaded APK does not match IdeaMine.")
        }

        // 3. Authoritative versionCode check
        val archiveVersionCode = PackageInfoCompat.getLongVersionCode(archiveInfo)
        val installedVersionCode = getInstalledVersionCode()
        if (archiveVersionCode <= installedVersionCode) {
            return VerifyResult.Invalid("Downloaded APK is not newer than the installed version.")
        }

        // 4. Signer certificate SHA-256 comparison
        val installedInfo = getInstalledPackageInfo()
        val installedDigest = installedInfo?.let { extractPrimarySignerSha256(it) }
        val archiveDigest = extractPrimarySignerSha256(archiveInfo)
        if (installedDigest == null || archiveDigest == null || installedDigest != archiveDigest) {
            return VerifyResult.Invalid(
                "This update was not signed with the IdeaMine key, so Android will not install it over your copy."
            )
        }

        return VerifyResult.Valid(archiveVersionCode)
    }

    @Suppress("DEPRECATION")
    private fun getInstalledPackageInfo(): PackageInfo? {
        return try {
            val pm = appContext.packageManager
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageManager.GET_SIGNING_CERTIFICATES
            } else {
                PackageManager.GET_SIGNATURES
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageInfo(
                    appContext.packageName,
                    PackageManager.PackageInfoFlags.of(flags.toLong())
                )
            } else {
                pm.getPackageInfo(appContext.packageName, flags)
            }
        } catch (_: Exception) {
            null
        }
    }

    @Suppress("DEPRECATION")
    private fun getArchivePackageInfo(apkPath: String): PackageInfo? {
        return try {
            val pm = appContext.packageManager
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageManager.GET_ACTIVITIES or PackageManager.GET_SIGNING_CERTIFICATES
            } else {
                PackageManager.GET_ACTIVITIES or PackageManager.GET_SIGNATURES
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageArchiveInfo(
                    apkPath,
                    PackageManager.PackageInfoFlags.of(flags.toLong())
                )
            } else {
                pm.getPackageArchiveInfo(apkPath, flags)
            }
        } catch (_: Exception) {
            null
        }
    }

    @Suppress("DEPRECATION")
    private fun extractPrimarySignerSha256(info: PackageInfo): String? {
        val certBytes = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val signingInfo = info.signingInfo ?: return null
            val signers = if (signingInfo.hasMultipleSigners()) {
                signingInfo.apkContentsSigners
            } else {
                signingInfo.signingCertificateHistory ?: signingInfo.apkContentsSigners
            }
            signers?.firstOrNull()?.toByteArray()
        } else {
            info.signatures?.firstOrNull()?.toByteArray()
        } ?: return null

        val digest = MessageDigest.getInstance("SHA-256").digest(certBytes)
        return digest.joinToString("") { "%02X".format(it) }
    }

    private fun parseRelease(body: String): ReleaseInfo? {
        return try {
            val json = JSONObject(body)
            if (json.optBoolean("draft", false)) return null
            val isPrerelease = json.optBoolean("prerelease", false)
            if (isPrerelease && !BuildConfig.DEBUG) return null

            val tagName = json.optString("tag_name", "").trim()
            if (tagName.isBlank()) return null

            val htmlUrl = json.optString("html_url", "").trim()
            val publishedAt = json.optString("published_at", "").trim()
            val assets = json.optJSONArray("assets")

            var preferredUrl = ""
            var preferredSize = -1L
            var fallbackUrl = ""
            var fallbackSize = -1L

            if (assets != null) {
                for (i in 0 until assets.length()) {
                    val asset = assets.optJSONObject(i) ?: continue
                    val name = asset.optString("name", "").trim()
                    val downloadUrl = asset.optString("browser_download_url", "").trim()
                    val size = asset.optLong("size", -1L)
                    if (!name.lowercase(Locale.ROOT).endsWith(".apk")) continue
                    if (!isAllowedReleaseAssetUrl(downloadUrl)) continue

                    if (name == PREFERRED_APK_NAME) {
                        preferredUrl = downloadUrl
                        preferredSize = size
                        break
                    }
                    if (fallbackUrl.isEmpty()) {
                        fallbackUrl = downloadUrl
                        fallbackSize = size
                    }
                }
            }

            val chosenUrl = preferredUrl.ifEmpty { fallbackUrl }
            val chosenSize = if (preferredUrl.isNotEmpty()) preferredSize else fallbackSize
            if (chosenUrl.isEmpty()) return null

            ReleaseInfo(
                tag = tagName,
                remoteVersion = normalizeVersion(tagName),
                assetUrl = chosenUrl,
                assetSize = chosenSize,
                htmlUrl = htmlUrl,
                publishedAt = publishedAt
            )
        } catch (_: Exception) {
            null
        }
    }

    private fun computeRateLimitBackoff(conn: HttpURLConnection, now: Long): Long {
        val retryAfterSec = conn.getHeaderField("Retry-After")?.trim()?.toLongOrNull()
        if (retryAfterSec != null && retryAfterSec > 0L) {
            return now + retryAfterSec * 1000L
        }
        val remaining = conn.getHeaderField("X-RateLimit-Remaining")?.trim()?.toIntOrNull()
        val resetEpochSec = conn.getHeaderField("X-RateLimit-Reset")?.trim()?.toLongOrNull()
        if (remaining == 0 && resetEpochSec != null && resetEpochSec * 1000L > now) {
            return resetEpochSec * 1000L
        }
        return now + DEFAULT_RATE_LIMIT_BACKOFF_MS
    }

    private fun cleanupExpiredApks(now: Long) {
        val dir = updatesDir()
        if (!dir.isDirectory) return
        val activePendingPath = store.pendingInstallPath
        dir.listFiles()?.forEach { file ->
            if (activePendingPath != null && file.absolutePath == activePendingPath) return@forEach
            if (file.name.endsWith(".apk") && now - file.lastModified() > MAX_APK_AGE_MS) {
                file.delete()
            }
        }
    }

    private fun cleanupPartFiles() {
        val dir = updatesDir()
        if (!dir.isDirectory) return
        dir.listFiles()?.forEach { file ->
            if (file.name.endsWith(".part")) {
                file.delete()
            }
        }
    }

    private fun apkFileForTag(tag: String): File {
        val safeTag = tag.replace(Regex("[^A-Za-z0-9._-]"), "_")
        return File(updatesDir(), "IdeaMine-$safeTag.apk")
    }

    companion object {
        private const val TAG = "ApkUpdater"
        private const val LATEST_RELEASE_API =
            "https://api.github.com/repos/justcooking/IdeaMine/releases/latest"
        private const val USER_AGENT = "IdeaMine-Android"
        private const val EXPECTED_PACKAGE_NAME = "me.nejadihsan.ideamine"
        private const val PREFERRED_APK_NAME = "app-release.apk"
        private const val UPDATES_DIR_NAME = "updates"

        private const val CONNECT_TIMEOUT_MS = 30_000
        private const val READ_TIMEOUT_MS = 60_000
        private const val DOWNLOAD_BUFFER_SIZE = 64 * 1024
        private const val MAX_REDIRECTS = 5

        const val LAUNCH_CACHE_MS = 6L * 60L * 60L * 1000L
        private const val EXPLICIT_FLOOR_MS = 60L * 1000L
        private const val DEFAULT_RATE_LIMIT_BACKOFF_MS = 15L * 60L * 1000L
        private const val MAX_APK_AGE_MS = 24L * 60L * 60L * 1000L
        const val SNOOZE_DURATION_MS = 24L * 60L * 60L * 1000L
        const val PENDING_INSTALL_CANCEL_TIMEOUT_MS = 2L * 60L * 1000L

        private val ALLOWED_ASSET_HOSTS = setOf(
            "github.com",
            "objects.githubusercontent.com"
        )

        fun isAllowedReleaseAssetUrl(url: String): Boolean {
            if (!url.startsWith("https://", ignoreCase = true)) return false
            val host = runCatching { Uri.parse(url).host?.lowercase(Locale.ROOT) }.getOrNull()
                ?: return false
            return host in ALLOWED_ASSET_HOSTS
        }

        fun normalizeVersion(raw: String): String {
            return raw.trim().removePrefix("v").removePrefix("V")
        }

        fun compareVersions(remote: String, installed: String): Int {
            val a = parseVersionParts(remote)
            val b = parseVersionParts(installed)
            val maxLen = maxOf(a.size, b.size)
            for (i in 0 until maxLen) {
                val ai = a.getOrElse(i) { 0 }
                val bi = b.getOrElse(i) { 0 }
                if (ai != bi) return ai.compareTo(bi)
            }
            return 0
        }

        private fun parseVersionParts(raw: String): List<Int> {
            val core = normalizeVersion(raw)
                .substringBefore('-')
                .substringBefore('+')
            if (core.isBlank()) return listOf(0)
            return core.split('.').map { part ->
                val digits = part.takeWhile { it.isDigit() }
                digits.toIntOrNull() ?: 0
            }
        }
    }
}
