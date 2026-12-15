package me.nejadihsan.ideamine.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(entities = [PendingIdeaEntity::class], version = 1, exportSchema = false)
abstract class IdeaMineDatabase : RoomDatabase() {
    abstract fun pendingIdeaDao(): PendingIdeaDao

    companion object {
        @Volatile
        private var instance: IdeaMineDatabase? = null

        fun getInstance(context: Context): IdeaMineDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    IdeaMineDatabase::class.java,
                    "ideamine_offline.db"
                ).build().also { instance = it }
            }
        }
    }
}
