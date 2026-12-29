package me.nejadihsan.ideamine

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.platform.ComposeView
import androidx.core.content.FileProvider
import androidx.lifecycle.lifecycleScope
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebViewAssetLoader
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import me.nejadihsan.ideamine.bridge.IdeaMineJsBridge
import me.nejadihsan.ideamine.data.IdeaMineDatabase
import me.nejadihsan.ideamine.data.VaultSessionStore
import me.nejadihsan.ideamine.security.BiometricLockHelper
import me.nejadihsan.ideamine.sync.IdeaSyncWorker
import me.nejadihsan.ideamine.update.ApkUpdater
import me.nejadihsan.ideamine.update.CheckResult
import me.nejadihsan.ideamine.update.ReleaseInfo
import me.nejadihsan.ideamine.update.UpdateDialogOverlay
import me.nejadihsan.ideamine.update.UpdateProgress
import me.nejadihsan.ideamine.update.UpdateStateStore
import java.io.File

class MainActivity : AppCompatActivity() {

    private data class PendingExport(
        val filename: String,
        val content: String,
        val mimeType: String
    )

    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var lockOverlay: LinearLayout
    private lateinit var updateOverlayView: ComposeView
    private lateinit var sessionStore: VaultSessionStore
    private lateinit var database: IdeaMineDatabase
    private lateinit var updateStore: UpdateStateStore
    private lateinit var apkUpdater: ApkUpdater

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingExport: PendingExport? = null
    private var pendingReadyInstall: UpdateProgress.ReadyToInstall? = null
    private var isUnlockedThisSession = false
    private var wentToBackground = false
    private var webViewLoadedOnce = false
    private var launchUpdateCheckStarted = false

    private val dialogReleaseState = mutableStateOf<ReleaseInfo?>(null)

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        filePathCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
        filePathCallback = null
    }

    private val legacyExportPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted: Boolean ->
        val export = pendingExport
        pendingExport = null
        if (export == null) return@registerForActivityResult

        if (!granted) {
            Toast.makeText(
                this,
                "Storage permission is required to save exports to Downloads.",
                Toast.LENGTH_LONG
            ).show()
            return@registerForActivityResult
        }

        lifecycleScope.launch(Dispatchers.IO) {
            val savedName = runCatching {
                IdeaMineJsBridge.saveFileToDownloads(
                    context = applicationContext,
                    filename = export.filename,
                    content = export.content,
                    mimeType = export.mimeType
                )
            }.getOrNull()

            withContext(Dispatchers.Main) {
                val msg = if (savedName != null) {
                    "Saved to Downloads/$savedName"
                } else {
                    "Could not save export to Downloads."
                }
                Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
            }
        }
    }

    private val unknownSourcesLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        val ready = pendingReadyInstall
        if (ready == null) return@registerForActivityResult
        if (packageManager.canRequestPackageInstalls()) {
            pendingReadyInstall = null
            fireInstallIntent(ready)
        } else {
            Toast.makeText(
                this,
                "IdeaMine needs permission to install apps. Tap Update again after allowing it.",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private val installApkLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        // Installer often returns RESULT_CANCELED regardless of outcome;
        // actual install confirmation happens via pending_install_version_code on next launch.
    }

    private val syncReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (::webView.isInitialized) {
                webView.reload()
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        sessionStore = VaultSessionStore(this)
        database = IdeaMineDatabase.getInstance(this)
        updateStore = UpdateStateStore(this)
        apkUpdater = ApkUpdater(this, updateStore)

        // Confirm any pending APK install before running update checks
        reconcilePendingInstall()

        val root = FrameLayout(this)
        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }
        swipeRefresh = SwipeRefreshLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setColorSchemeColors(0xFF141414.toInt(), 0xFF6366F1.toInt())
            setOnChildScrollUpCallback { _, _ -> webView.scrollY > 0 }
            setOnRefreshListener { refreshWebView() }
            addView(webView)
        }
        lockOverlay = buildLockOverlay()
        updateOverlayView = ComposeView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            visibility = View.GONE
            setContent {
                val release = dialogReleaseState.value
                val progress by apkUpdater.progress.collectAsState()
                UpdateDialogOverlay(
                    release = release,
                    installedVersionName = apkUpdater.getInstalledVersionName(),
                    installedVersionCode = apkUpdater.getInstalledVersionCode(),
                    progress = progress,
                    onStartUpdate = { startUpdateDownloadFromDialog() },
                    onSnooze = {
                        release?.let {
                            updateStore.snoozeTag(
                                it.tag,
                                System.currentTimeMillis() + ApkUpdater.SNOOZE_DURATION_MS
                            )
                        }
                        dismissUpdateDialog()
                    },
                    onCancelDownload = {
                        apkUpdater.cancelDownload()
                        dismissUpdateDialog()
                    },
                    onInstallReady = { ready ->
                        dismissUpdateDialog()
                        requestInstallApk(ready)
                    },
                    onDismiss = { dismissUpdateDialog() }
                )
            }
        }

        root.addView(swipeRefresh)
        root.addView(lockOverlay)
        root.addView(updateOverlayView)
        setContentView(root)

        configureWebView()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        val filter = IntentFilter(IdeaSyncWorker.ACTION_IDEAS_SYNCED)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(syncReceiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(syncReceiver, filter)
        }

        webView.loadUrl(if (isOnline()) LIVE_URL else OFFLINE_URL)
        maybeRequireBiometricUnlock()
    }

    override fun onStart() {
        super.onStart()
        IdeaSyncWorker.enqueue(this)
        if (wentToBackground) {
            wentToBackground = false
            isUnlockedThisSession = false
            maybeRequireBiometricUnlock()
        }
    }

    override fun onResume() {
        super.onResume()
        reconcilePendingInstall()
    }

    override fun onStop() {
        super.onStop()
        wentToBackground = true
    }

    override fun onDestroy() {
        unregisterReceiver(syncReceiver)
        super.onDestroy()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mediaPlaybackRequiresUserGesture = false
            setSupportMultipleWindows(false)
        }

        webView.addJavascriptInterface(
            IdeaMineJsBridge(
                context = this,
                sessionStore = sessionStore,
                database = database,
                onRequestLegacyExport = { filename, content, mimeType ->
                    if (!isFinishing && !isDestroyed) {
                        pendingExport = PendingExport(filename, content, mimeType)
                        legacyExportPermissionLauncher.launch(
                            Manifest.permission.WRITE_EXTERNAL_STORAGE
                        )
                    }
                },
                apkUpdater = apkUpdater,
                onStartApkUpdateCheck = {
                    apkUpdater.startCheck(lifecycleScope)
                },
                onStartApkUpdateDownload = {
                    apkUpdater.startDownload(lifecycleScope) { ready ->
                        runOnUiThread {
                            if (!isFinishing && !isDestroyed) {
                                requestInstallApk(ready)
                            }
                        }
                    }
                }
            ),
            "IdeaMineNative"
        )

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val url = request.url
                if (url.host != APP_HOST) return null

                // Map https://appassets.androidplatform.net/... -> assets/www/...
                val rawPath = url.path.orEmpty()
                val path = if (rawPath.isEmpty() || rawPath == "/") "/index.html" else rawPath
                val hasFileExtension = path.substringAfterLast('/').contains('.')

                // SPA fallback for client-side React Router routes (/ideas, /graph, /settings, etc.)
                if (!hasFileExtension) {
                    return assetLoader.shouldInterceptRequest(
                        Uri.parse("https://$APP_HOST/www/index.html")
                    )
                }

                val assetUri = Uri.parse("https://$APP_HOST/www$path")
                val direct = assetLoader.shouldInterceptRequest(assetUri)
                if (direct != null && direct.data != null) return direct
                return null
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url
                if (uri.host == LIVE_HOST || uri.host == APP_HOST) return false
                // Open external links (references, docs, etc.) in the system browser
                startActivity(Intent(Intent.ACTION_VIEW, uri))
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                swipeRefresh.isRefreshing = false
                if (!webViewLoadedOnce) {
                    webViewLoadedOnce = true
                    maybeRunLaunchUpdateCheck()
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                swipeRefresh.isRefreshing = false
                if (request?.isForMainFrame == true && request.url.host == LIVE_HOST) {
                    view?.loadUrl(OFFLINE_URL)
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                val rawTypes = fileChooserParams?.acceptTypes.orEmpty().filter { it.isNotBlank() }
                val hasExtensions = rawTypes.any { it.startsWith(".") }
                val mimeTypes = if (rawTypes.isEmpty() || hasExtensions) {
                    arrayOf("*/*")
                } else {
                    rawTypes.toTypedArray()
                }
                fileChooserLauncher.launch(mimeTypes)
                return true
            }
        }
    }

    private fun reconcilePendingInstall() {
        val pendingCode = updateStore.pendingInstallVersionCode
        if (pendingCode <= 0L) return

        val installedCode = apkUpdater.getInstalledVersionCode()
        val pendingTag = updateStore.pendingInstallTag
        val pendingPath = updateStore.pendingInstallPath
        val firedAt = updateStore.pendingInstallFiredAt

        if (installedCode >= pendingCode) {
            updateStore.clearPendingInstall()
            pendingPath?.let { File(it).delete() }
            apkUpdater.cleanupOtherApks()
            val displayTag = pendingTag?.let { ApkUpdater.normalizeVersion(it) }
                ?: apkUpdater.getInstalledVersionName()
            Toast.makeText(this, "Updated to v$displayTag", Toast.LENGTH_LONG).show()
            return
        }

        val elapsed = System.currentTimeMillis() - firedAt
        if (firedAt > 0L && elapsed >= ApkUpdater.PENDING_INSTALL_CANCEL_TIMEOUT_MS) {
            updateStore.clearPendingInstall()
            pendingPath?.let { File(it).delete() }
        }
    }

    private fun maybeRunLaunchUpdateCheck() {
        if (launchUpdateCheckStarted) return
        if (!webViewLoadedOnce) return
        if (lockOverlay.visibility == View.VISIBLE) return

        val now = System.currentTimeMillis()
        if (updateStore.lastCheckAt > 0L && now - updateStore.lastCheckAt < ApkUpdater.LAUNCH_CACHE_MS) {
            launchUpdateCheckStarted = true
            return
        }

        launchUpdateCheckStarted = true
        lifecycleScope.launch {
            val result = apkUpdater.checkForUpdate(force = false)
            if (result is CheckResult.UpdateAvailable) {
                val checkNow = System.currentTimeMillis()
                if (!updateStore.isTagSnoozed(result.release.tag, checkNow) &&
                    !isFinishing &&
                    !isDestroyed &&
                    lockOverlay.visibility != View.VISIBLE
                ) {
                    showUpdateDialog(result.release)
                }
            }
        }
    }

    private fun showUpdateDialog(release: ReleaseInfo) {
        dialogReleaseState.value = release
        updateOverlayView.visibility = View.VISIBLE
    }

    private fun dismissUpdateDialog() {
        dialogReleaseState.value = null
        updateOverlayView.visibility = View.GONE
    }

    private fun startUpdateDownloadFromDialog() {
        apkUpdater.startDownload(lifecycleScope) { ready ->
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    dismissUpdateDialog()
                    requestInstallApk(ready)
                }
            }
        }
    }

    private fun requestInstallApk(ready: UpdateProgress.ReadyToInstall) {
        if (!packageManager.canRequestPackageInstalls()) {
            pendingReadyInstall = ready
            val intent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:$packageName")
            )
            unknownSourcesLauncher.launch(intent)
            return
        }
        fireInstallIntent(ready)
    }

    private fun fireInstallIntent(ready: UpdateProgress.ReadyToInstall) {
        val apkFile = File(ready.apkPath)
        if (!apkFile.isFile) {
            Toast.makeText(
                this,
                "Downloaded update file is missing. Tap Update to download again.",
                Toast.LENGTH_LONG
            ).show()
            return
        }

        updateStore.setPendingInstall(
            versionCode = ready.versionCode,
            tag = ready.tag,
            path = apkFile.absolutePath,
            firedAt = System.currentTimeMillis()
        )

        val apkUri = FileProvider.getUriForFile(
            this,
            "$packageName.fileprovider",
            apkFile
        )
        val intent = Intent(Intent.ACTION_VIEW)
            .setDataAndType(apkUri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)

        installApkLauncher.launch(intent)
    }

    private fun buildLockOverlay(): LinearLayout {
        val density = resources.displayMetrics.density
        val pad = (24 * density).toInt()

        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(pad, pad, pad, pad)
            setBackgroundColor(0xFF0E0E10.toInt())
            visibility = View.GONE
            isClickable = true
            isFocusable = true

            addView(TextView(context).apply {
                text = "IdeaMine Locked"
                textSize = 22f
                setTextColor(0xFFF4F4F2.toInt())
                gravity = Gravity.CENTER
            })

            addView(TextView(context).apply {
                text = "Authenticate to unlock your private vault"
                textSize = 13f
                setTextColor(0xFFA1A1AA.toInt())
                gravity = Gravity.CENTER
                setPadding(0, (8 * density).toInt(), 0, (24 * density).toInt())
            })

            addView(Button(context).apply {
                text = "Unlock Vault"
                setOnClickListener { triggerBiometricPrompt() }
            })
        }
    }

    private fun maybeRequireBiometricUnlock() {
        if (!sessionStore.biometricLockEnabled || isUnlockedThisSession) {
            lockOverlay.visibility = View.GONE
            maybeRunLaunchUpdateCheck()
            return
        }
        if (!BiometricLockHelper.isAvailable(this)) {
            lockOverlay.visibility = View.GONE
            maybeRunLaunchUpdateCheck()
            return
        }
        lockOverlay.visibility = View.VISIBLE
        triggerBiometricPrompt()
    }

    private fun triggerBiometricPrompt() {
        BiometricLockHelper.authenticate(
            activity = this,
            onSuccess = {
                isUnlockedThisSession = true
                lockOverlay.visibility = View.GONE
                maybeRunLaunchUpdateCheck()
            },
            onError = {
                // Keep lock overlay visible so user can tap "Unlock Vault" to retry
                lockOverlay.visibility = View.VISIBLE
            }
        )
    }

    private fun refreshWebView() {
        val currentHost = Uri.parse(webView.url.orEmpty()).host
        if (currentHost == APP_HOST && isOnline()) {
            webView.loadUrl(LIVE_URL)
        } else {
            webView.reload()
        }
    }

    private fun isOnline(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    }

    companion object {
        private const val LIVE_HOST = "ideamine.nejadihsan.me"
        private const val LIVE_URL = "https://$LIVE_HOST/ideas"
        private const val APP_HOST = "appassets.androidplatform.net"
        private const val OFFLINE_URL = "https://$APP_HOST/ideas"
    }
}
