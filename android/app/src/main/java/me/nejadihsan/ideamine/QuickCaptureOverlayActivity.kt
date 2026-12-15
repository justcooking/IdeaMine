package me.nejadihsan.ideamine

import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import me.nejadihsan.ideamine.data.IdeaMineDatabase
import me.nejadihsan.ideamine.data.PendingIdeaEntity
import me.nejadihsan.ideamine.data.VaultSessionStore
import me.nejadihsan.ideamine.sync.IdeaSyncWorker
import me.nejadihsan.ideamine.widget.QuickCaptureWidgetProvider
import java.time.Instant

class QuickCaptureOverlayActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val sharedSubject = intent?.getStringExtra(Intent.EXTRA_SUBJECT)?.trim().orEmpty()
        val sharedText = intent?.getStringExtra(Intent.EXTRA_TEXT)?.trim().orEmpty()

        val initialTitle = when {
            sharedSubject.isNotBlank() -> sharedSubject
            sharedText.startsWith("http://") || sharedText.startsWith("https://") -> "Saved link"
            else -> ""
        }

        val sessionStore = VaultSessionStore(this)
        val isSignedIn = sessionStore.isSignedIn()

        setContent {
            val dark = isSystemInDarkTheme()
            val scheme = if (dark) {
                darkColorScheme(
                    background = Color(0xFF0E0E10),
                    surface = Color(0xFF161618),
                    primary = Color(0xFFF4F4F2),
                    onPrimary = Color(0xFF141414),
                    secondary = Color(0xFFB4A7FF),
                    onSurface = Color(0xFFF4F4F2),
                    onSurfaceVariant = Color(0xFFA1A1AA),
                    outline = Color(0xFF2B2B30)
                )
            } else {
                lightColorScheme(
                    background = Color(0xFFEDEDEC),
                    surface = Color(0xFFF6F6F5),
                    primary = Color(0xFF141414),
                    onPrimary = Color(0xFFFFFFFF),
                    secondary = Color(0xFF7C69EF),
                    onSurface = Color(0xFF141414),
                    onSurfaceVariant = Color(0xFF525252),
                    outline = Color(0xFFD4D4D2)
                )
            }

            MaterialTheme(colorScheme = scheme) {
                QuickCaptureSheet(
                    initialTitle = initialTitle,
                    initialNotes = sharedText,
                    isSignedIn = isSignedIn,
                    onDismiss = { finish() },
                    onSave = { title, description, notes ->
                        saveOfflineAndSync(title, description, notes)
                    }
                )
            }
        }
    }

    private suspend fun saveOfflineAndSync(title: String, description: String, notes: String) {
        withContext(Dispatchers.IO) {
            val db = IdeaMineDatabase.getInstance(applicationContext)
            db.pendingIdeaDao().insert(
                PendingIdeaEntity(
                    title = title.trim(),
                    description = description.trim().ifBlank { null },
                    contentText = notes.trim().ifBlank { null },
                    createdAtIso = Instant.now().toString()
                )
            )
            IdeaSyncWorker.enqueue(applicationContext)
            QuickCaptureWidgetProvider.refreshAll(applicationContext)
        }
        Toast.makeText(
            this,
            "Saved to IdeaMine (syncs automatically)",
            Toast.LENGTH_SHORT
        ).show()
        finish()
    }
}

@Composable
private fun QuickCaptureSheet(
    initialTitle: String,
    initialNotes: String,
    isSignedIn: Boolean,
    onDismiss: () -> Unit,
    onSave: suspend (title: String, description: String, notes: String) -> Unit
) {
    var title by remember { mutableStateOf(initialTitle) }
    var description by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf(initialNotes) }
    var saving by remember { mutableStateOf(false) }

    val focusRequester = remember { FocusRequester() }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        focusRequester.requestFocus()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = onDismiss
            ),
        contentAlignment = Alignment.BottomCenter
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .imePadding()
                .navigationBarsPadding()
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = {}
                ),
            shape = RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp),
            color = MaterialTheme.colorScheme.surface,
            tonalElevation = 2.dp
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text(
                            text = "Quick Capture",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = if (isSignedIn) {
                                "Offline-first · syncs automatically to your vault"
                            } else {
                                "Saved locally · sign in inside IdeaMine to sync"
                            },
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(
                            imageVector = Icons.Rounded.Close,
                            contentDescription = "Close",
                            modifier = Modifier.size(20.dp),
                            tint = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                val fieldColors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.secondary,
                    unfocusedBorderColor = MaterialTheme.colorScheme.outline
                )

                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Title") },
                    placeholder = { Text("What's the idea?") },
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier
                        .fillMaxWidth()
                        .focusRequester(focusRequester)
                )

                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Description (optional)") },
                    placeholder = { Text("Short 1–2 line summary...") },
                    maxLines = 2,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Notes / Link (optional)") },
                    placeholder = { Text("Details, context, or shared URL...") },
                    minLines = 3,
                    maxLines = 5,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(2.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    TextButton(onClick = onDismiss, enabled = !saving) {
                        Text("Cancel", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Button(
                        onClick = {
                            if (title.isBlank() || saving) return@Button
                            saving = true
                            scope.launch {
                                onSave(title, description, notes)
                            }
                        },
                        enabled = title.isNotBlank() && !saving,
                        shape = RoundedCornerShape(999.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MaterialTheme.colorScheme.primary,
                            contentColor = MaterialTheme.colorScheme.onPrimary
                        )
                    ) {
                        Text(if (saving) "Saving..." else "Save Idea")
                    }
                }
            }
        }
    }
}
