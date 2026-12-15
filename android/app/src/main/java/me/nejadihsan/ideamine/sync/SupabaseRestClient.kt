package me.nejadihsan.ideamine.sync

import me.nejadihsan.ideamine.BuildConfig
import me.nejadihsan.ideamine.data.PendingIdeaEntity
import me.nejadihsan.ideamine.data.VaultSessionStore
import org.json.JSONObject
import java.io.BufferedReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

sealed class SyncResult {
    data object Success : SyncResult()
    data class RetryableError(val message: String) : SyncResult()
    data class AuthRequired(val message: String) : SyncResult()
}

class SupabaseRestClient(private val sessionStore: VaultSessionStore) {

    fun insertIdea(idea: PendingIdeaEntity): SyncResult {
        val baseUrl = BuildConfig.SUPABASE_URL.trimEnd('/')
        val anonKey = BuildConfig.SUPABASE_ANON_KEY
        if (baseUrl.isBlank() || anonKey.isBlank()) {
            return SyncResult.RetryableError("Supabase URL/Anon key not configured in BuildConfig")
        }

        val userId = sessionStore.userId
        var accessToken = sessionStore.accessToken
        if (userId.isNullOrBlank() || accessToken.isNullOrBlank()) {
            return SyncResult.AuthRequired("Sign in inside IdeaMine to sync offline captures")
        }

        val firstAttempt = postIdea(baseUrl, anonKey, accessToken, userId, idea)
        if (firstAttempt.code in 200..299) {
            return SyncResult.Success
        }

        // If JWT expired, refresh once and retry
        if (firstAttempt.code == 401) {
            val refreshed = refreshAccessToken(baseUrl, anonKey)
            if (refreshed != null) {
                accessToken = refreshed
                val retry = postIdea(baseUrl, anonKey, accessToken, userId, idea)
                if (retry.code in 200..299) {
                    return SyncResult.Success
                }
                return SyncResult.RetryableError("HTTP ${retry.code}: ${retry.body}")
            }
            return SyncResult.AuthRequired("Session expired; open IdeaMine to refresh login")
        }

        return SyncResult.RetryableError("HTTP ${firstAttempt.code}: ${firstAttempt.body}")
    }

    private data class HttpResponse(val code: Int, val body: String)

    private fun postIdea(
        baseUrl: String,
        anonKey: String,
        accessToken: String,
        userId: String,
        idea: PendingIdeaEntity
    ): HttpResponse {
        val payload = JSONObject().apply {
            put("user_id", userId)
            put("title", idea.title.trim())
            if (!idea.description.isNullOrBlank()) {
                put("description", idea.description.trim())
            }
            if (!idea.contentText.isNullOrBlank()) {
                put("content_text", idea.contentText.trim())
            }
            put("created_at", idea.createdAtIso)
            put("updated_at", idea.createdAtIso)
        }

        val conn = (URL("$baseUrl/rest/v1/ideas").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 15_000
            readTimeout = 15_000
            doOutput = true
            setRequestProperty("apikey", anonKey)
            setRequestProperty("Authorization", "Bearer $accessToken")
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Prefer", "return=minimal")
        }

        return try {
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
                writer.write(payload.toString())
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = stream?.bufferedReader()?.use(BufferedReader::readText).orEmpty()
            HttpResponse(code, body)
        } finally {
            conn.disconnect()
        }
    }

    private fun refreshAccessToken(baseUrl: String, anonKey: String): String? {
        val refreshToken = sessionStore.refreshToken ?: return null
        val payload = JSONObject().apply {
            put("refresh_token", refreshToken)
        }

        val conn = (URL("$baseUrl/auth/v1/token?grant_type=refresh_token").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 15_000
            readTimeout = 15_000
            doOutput = true
            setRequestProperty("apikey", anonKey)
            setRequestProperty("Content-Type", "application/json")
        }

        return try {
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
                writer.write(payload.toString())
            }
            if (conn.responseCode !in 200..299) return null
            val body = conn.inputStream.bufferedReader().use(BufferedReader::readText)
            val json = JSONObject(body)
            val newAccess = json.optString("access_token", "")
            val newRefresh = json.optString("refresh_token", refreshToken)
            val userId = sessionStore.userId ?: json.optJSONObject("user")?.optString("id") ?: ""
            if (newAccess.isBlank()) return null
            sessionStore.saveSession(newAccess, newRefresh, userId)
            newAccess
        } catch (_: Exception) {
            null
        } finally {
            conn.disconnect()
        }
    }
}
