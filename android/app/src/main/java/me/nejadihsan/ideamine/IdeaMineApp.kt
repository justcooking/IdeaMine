package me.nejadihsan.ideamine

import android.app.Application
import me.nejadihsan.ideamine.data.IdeaMineDatabase
import me.nejadihsan.ideamine.data.VaultSessionStore
import me.nejadihsan.ideamine.sync.IdeaSyncWorker

class IdeaMineApp : Application() {
    lateinit var database: IdeaMineDatabase
        private set

    lateinit var sessionStore: VaultSessionStore
        private set

    override fun onCreate() {
        super.onCreate()
        database = IdeaMineDatabase.getInstance(this)
        sessionStore = VaultSessionStore(this)
        IdeaSyncWorker.enqueue(this)
    }
}
