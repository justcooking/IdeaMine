package me.nejadihsan.ideamine.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query

@Dao
interface PendingIdeaDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(idea: PendingIdeaEntity)

    @Query("SELECT * FROM pending_ideas ORDER BY createdAtIso ASC")
    suspend fun listAll(): List<PendingIdeaEntity>

    @Query("SELECT COUNT(*) FROM pending_ideas")
    suspend fun count(): Int

    @Query("SELECT COUNT(*) FROM pending_ideas")
    fun countSync(): Int

    @Query("DELETE FROM pending_ideas WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("UPDATE pending_ideas SET lastError = :error WHERE id = :id")
    suspend fun recordError(id: String, error: String?)
}
