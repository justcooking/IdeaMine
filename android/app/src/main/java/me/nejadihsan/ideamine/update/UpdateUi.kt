package me.nejadihsan.ideamine.update

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Composable
fun UpdateDialogOverlay(
    release: ReleaseInfo?,
    installedVersionName: String,
    installedVersionCode: Long,
    progress: UpdateProgress,
    onStartUpdate: () -> Unit,
    onSnooze: () -> Unit,
    onCancelDownload: () -> Unit,
    onInstallReady: (UpdateProgress.ReadyToInstall) -> Unit,
    onDismiss: () -> Unit
) {
    if (release == null) return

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
        when (progress) {
            is UpdateProgress.Downloading -> {
                AlertDialog(
                    onDismissRequest = {},
                    title = { Text("Downloading update") },
                    text = {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            val label = if (progress.percent >= 0) {
                                "Downloading IdeaMine ${release.remoteVersion}… ${progress.percent}%"
                            } else {
                                "Downloading IdeaMine ${release.remoteVersion}…"
                            }
                            Text(label, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(modifier = Modifier.height(14.dp))
                            if (progress.percent >= 0) {
                                LinearProgressIndicator(
                                    progress = { progress.percent / 100f },
                                    modifier = Modifier.fillMaxWidth(),
                                    color = MaterialTheme.colorScheme.secondary
                                )
                            } else {
                                LinearProgressIndicator(
                                    modifier = Modifier.fillMaxWidth(),
                                    color = MaterialTheme.colorScheme.secondary
                                )
                            }
                        }
                    },
                    confirmButton = {
                        TextButton(onClick = onCancelDownload) {
                            Text("Cancel")
                        }
                    }
                )
            }

            is UpdateProgress.Verifying -> {
                AlertDialog(
                    onDismissRequest = {},
                    title = { Text("Verifying update") },
                    text = {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                "Checking package integrity and signature…",
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(14.dp))
                            LinearProgressIndicator(
                                modifier = Modifier.fillMaxWidth(),
                                color = MaterialTheme.colorScheme.secondary
                            )
                        }
                    },
                    confirmButton = {}
                )
            }

            is UpdateProgress.ReadyToInstall -> {
                AlertDialog(
                    onDismissRequest = onDismiss,
                    title = { Text("Update ready") },
                    text = {
                        Text(
                            "IdeaMine ${release.remoteVersion} is verified and ready to install.",
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    },
                    confirmButton = {
                        Button(
                            onClick = { onInstallReady(progress) },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary
                            )
                        ) {
                            Text("Install")
                        }
                    },
                    dismissButton = {
                        TextButton(onClick = onDismiss) {
                            Text("Later")
                        }
                    }
                )
            }

            is UpdateProgress.Failed -> {
                AlertDialog(
                    onDismissRequest = onDismiss,
                    title = { Text("Update failed") },
                    text = {
                        Text(
                            progress.message,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    },
                    confirmButton = {
                        Button(
                            onClick = onStartUpdate,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary
                            )
                        ) {
                            Text("Try again")
                        }
                    },
                    dismissButton = {
                        TextButton(onClick = onDismiss) {
                            Text("Close")
                        }
                    }
                )
            }

            is UpdateProgress.Idle,
            is UpdateProgress.Checking,
            is UpdateProgress.Available,
            is UpdateProgress.UpToDate,
            is UpdateProgress.CheckFailed -> {
                AlertDialog(
                    onDismissRequest = onSnooze,
                    title = { Text("Update available") },
                    text = {
                        Text(
                            "IdeaMine ${release.remoteVersion} is available. You have $installedVersionName (build $installedVersionCode).",
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    },
                    confirmButton = {
                        Button(
                            onClick = onStartUpdate,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary
                            )
                        ) {
                            Text("Update")
                        }
                    },
                    dismissButton = {
                        TextButton(onClick = onSnooze) {
                            Text("Later")
                        }
                    }
                )
            }
        }
    }
}
