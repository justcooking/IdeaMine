package me.nejadihsan.ideamine.data

import androidx.room.Entity
import androidx.room.PrimaryKey
import java.util.UUID

@Entity(tableName = "pending_ideas")
data class PendingIdeaEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val title: String,
    val description: String? = null,
    val contentText: String? = null,
    val createdAtIso: String,
    val lastError: String? = null
)
