package me.nejadihsan.ideamine.sync

import android.content.Context
import android.content.Intent
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import me.nejadihsan.ideamine.data.IdeaMineDatabase
import me.nejadihsan.ideamine.data.VaultSessionStore
import me.nejadihsan.ideamine.widget.QuickCaptureWidgetProvider
import java.util.concurrent.TimeUnit

class IdeaSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val db = IdeaMineDatabase.getInstance(applicationContext)
        val dao = db.pendingIdeaDao()
        val pending = dao.listAll()
        if (pending.isEmpty()) {
            QuickCaptureWidgetProvider.refreshAll(applicationContext)
            return Result.success()
        }

        val sessionStore = VaultSessionStore(applicationContext)
        val client = SupabaseRestClient(sessionStore)

        var anySynced = false
        var shouldRetry = false

        for (idea in pending) {
            try {
                when (val result = client.insertIdea(idea)) {
                    is SyncResult.Success -> {
                        dao.deleteById(idea.id)
                        anySynced = true
                    }
                    is SyncResult.AuthRequired -> {
                        dao.recordError(idea.id, result.message)
                        // Stop until user opens the app and refreshes auth
                        QuickCaptureWidgetProvider.refreshAll(applicationContext)
                        return Result.success()
                    }
                    is SyncResult.RetryableError -> {
                        dao.recordError(idea.id, result.message)
                        shouldRetry = true
                    }
                }
            } catch (e: Exception) {
                dao.recordError(idea.id, e.message ?: "Network error")
                shouldRetry = true
            }
        }

        QuickCaptureWidgetProvider.refreshAll(applicationContext)

        if (anySynced) {
            val intent = Intent(ACTION_IDEAS_SYNCED).apply {
                setPackage(applicationContext.packageName)
            }
            applicationContext.sendBroadcast(intent)
        }

        return if (shouldRetry) Result.retry() else Result.success()
    }

    companion object {
        const val ACTION_IDEAS_SYNCED = "me.nejadihsan.ideamine.ACTION_IDEAS_SYNCED"
        private const val UNIQUE_WORK_NAME = "ideamine_offline_outbox_sync"

        fun enqueue(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = OneTimeWorkRequestBuilder<IdeaSyncWorker>()
                .setConstraints(constraints)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
                .build()

            WorkManager.getInstance(context.applicationContext)
                .enqueueUniqueWork(UNIQUE_WORK_NAME, ExistingWorkPolicy.REPLACE, request)
        }
    }
}
