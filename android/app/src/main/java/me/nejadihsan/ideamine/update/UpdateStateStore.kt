package me.nejadihsan.ideamine.update

import android.content.Context

class UpdateStateStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )

    var lastCheckAt: Long
        get() = prefs.getLong(KEY_LAST_CHECK_AT, 0L)
        set(value) = prefs.edit().putLong(KEY_LAST_CHECK_AT, value).apply()

    var nextCheckAfter: Long
        get() = prefs.getLong(KEY_NEXT_CHECK_AFTER, 0L)
        set(value) = prefs.edit().putLong(KEY_NEXT_CHECK_AFTER, value).apply()

    var etag: String?
        get() = prefs.getString(KEY_ETAG, null)
        set(value) = prefs.edit().putString(KEY_ETAG, value).apply()

    var latestTag: String?
        get() = prefs.getString(KEY_LATEST_TAG, null)
        set(value) = prefs.edit().putString(KEY_LATEST_TAG, value).apply()

    var latestAssetUrl: String?
        get() = prefs.getString(KEY_LATEST_ASSET_URL, null)
        set(value) = prefs.edit().putString(KEY_LATEST_ASSET_URL, value).apply()

    var latestAssetSize: Long
        get() = prefs.getLong(KEY_LATEST_ASSET_SIZE, -1L)
        set(value) = prefs.edit().putLong(KEY_LATEST_ASSET_SIZE, value).apply()

    var latestHtmlUrl: String?
        get() = prefs.getString(KEY_LATEST_HTML_URL, null)
        set(value) = prefs.edit().putString(KEY_LATEST_HTML_URL, value).apply()

    var latestPublishedAt: String?
        get() = prefs.getString(KEY_LATEST_PUBLISHED_AT, null)
        set(value) = prefs.edit().putString(KEY_LATEST_PUBLISHED_AT, value).apply()

    var pendingInstallVersionCode: Long
        get() = prefs.getLong(KEY_PENDING_INSTALL_VERSION_CODE, -1L)
        set(value) = prefs.edit().putLong(KEY_PENDING_INSTALL_VERSION_CODE, value).apply()

    var pendingInstallTag: String?
        get() = prefs.getString(KEY_PENDING_INSTALL_TAG, null)
        set(value) = prefs.edit().putString(KEY_PENDING_INSTALL_TAG, value).apply()

    var pendingInstallPath: String?
        get() = prefs.getString(KEY_PENDING_INSTALL_PATH, null)
        set(value) = prefs.edit().putString(KEY_PENDING_INSTALL_PATH, value).apply()

    var pendingInstallFiredAt: Long
        get() = prefs.getLong(KEY_PENDING_INSTALL_FIRED_AT, 0L)
        set(value) = prefs.edit().putLong(KEY_PENDING_INSTALL_FIRED_AT, value).apply()

    var snoozedTag: String?
        get() = prefs.getString(KEY_SNOOZED_TAG, null)
        set(value) = prefs.edit().putString(KEY_SNOOZED_TAG, value).apply()

    var snoozedUntil: Long
        get() = prefs.getLong(KEY_SNOOZED_UNTIL, 0L)
        set(value) = prefs.edit().putLong(KEY_SNOOZED_UNTIL, value).apply()

    fun saveRelease(
        etag: String?,
        tag: String?,
        assetUrl: String?,
        assetSize: Long,
        htmlUrl: String?,
        publishedAt: String?,
        checkedAt: Long
    ) {
        prefs.edit().apply {
            if (etag != null) putString(KEY_ETAG, etag) else remove(KEY_ETAG)
            if (tag != null) putString(KEY_LATEST_TAG, tag) else remove(KEY_LATEST_TAG)
            if (assetUrl != null) putString(KEY_LATEST_ASSET_URL, assetUrl) else remove(KEY_LATEST_ASSET_URL)
            putLong(KEY_LATEST_ASSET_SIZE, assetSize)
            if (htmlUrl != null) putString(KEY_LATEST_HTML_URL, htmlUrl) else remove(KEY_LATEST_HTML_URL)
            if (publishedAt != null) putString(KEY_LATEST_PUBLISHED_AT, publishedAt) else remove(KEY_LATEST_PUBLISHED_AT)
            putLong(KEY_LAST_CHECK_AT, checkedAt)
            putLong(KEY_NEXT_CHECK_AFTER, 0L)
        }.apply()
    }

    fun setPendingInstall(versionCode: Long, tag: String, path: String, firedAt: Long) {
        prefs.edit()
            .putLong(KEY_PENDING_INSTALL_VERSION_CODE, versionCode)
            .putString(KEY_PENDING_INSTALL_TAG, tag)
            .putString(KEY_PENDING_INSTALL_PATH, path)
            .putLong(KEY_PENDING_INSTALL_FIRED_AT, firedAt)
            .commit()
    }

    fun clearPendingInstall() {
        prefs.edit()
            .remove(KEY_PENDING_INSTALL_VERSION_CODE)
            .remove(KEY_PENDING_INSTALL_TAG)
            .remove(KEY_PENDING_INSTALL_PATH)
            .remove(KEY_PENDING_INSTALL_FIRED_AT)
            .apply()
    }

    fun snoozeTag(tag: String, untilMillis: Long) {
        prefs.edit()
            .putString(KEY_SNOOZED_TAG, tag)
            .putLong(KEY_SNOOZED_UNTIL, untilMillis)
            .apply()
    }

    fun isTagSnoozed(tag: String, nowMillis: Long): Boolean {
        val saved = snoozedTag ?: return false
        return saved == tag && nowMillis < snoozedUntil
    }

    companion object {
        private const val PREFS_NAME = "updater_prefs"
        private const val KEY_LAST_CHECK_AT = "last_check_at"
        private const val KEY_NEXT_CHECK_AFTER = "next_check_after"
        private const val KEY_ETAG = "etag"
        private const val KEY_LATEST_TAG = "latest_tag"
        private const val KEY_LATEST_ASSET_URL = "latest_asset_url"
        private const val KEY_LATEST_ASSET_SIZE = "latest_asset_size"
        private const val KEY_LATEST_HTML_URL = "latest_html_url"
        private const val KEY_LATEST_PUBLISHED_AT = "latest_published_at"
        private const val KEY_PENDING_INSTALL_VERSION_CODE = "pending_install_version_code"
        private const val KEY_PENDING_INSTALL_TAG = "pending_install_tag"
        private const val KEY_PENDING_INSTALL_PATH = "pending_install_path"
        private const val KEY_PENDING_INSTALL_FIRED_AT = "pending_install_fired_at"
        private const val KEY_SNOOZED_TAG = "snoozed_tag"
        private const val KEY_SNOOZED_UNTIL = "snoozed_until"
    }
}
