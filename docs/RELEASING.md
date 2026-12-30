# Releasing IdeaMine for Android

Web changes deploy automatically to `ideamine.nejadihsan.me` on Vercel and appear inside the Android app on next open. Only native Android changes (Kotlin, `AndroidManifest.xml`, JS bridge, Gradle config) require a new APK release.

## Prerequisites (one-time repo secrets)

Configure these four GitHub Actions secrets in **Settings → Secrets and variables → Actions** (never commit the keystore or passwords):

- `IDEAMINE_KEYSTORE_BASE64`: single-line base64 of the release keystore that signed `v1.0.0` (`base64 -w 0 release.keystore` on Linux, or `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.keystore"))` in PowerShell)
- `IDEAMINE_KEYSTORE_PASSWORD`: keystore password
- `IDEAMINE_KEY_ALIAS`: key alias inside the keystore
- `IDEAMINE_KEY_PASSWORD`: key password

Expected release signing certificate (`v1.0.0`):
- Subject: `CN=IdeaMine, O=NejadIhsan, C=IN`
- SHA-256: `86:C2:77:7E:13:B7:94:6E:D7:97:B0:0D:D0:BE:7E:68:FD:C1:6F:99:3F:C4:FC:3C:B3:8D:CE:95:7D:43:0F:EA`

The release workflow verifies the built APK against this exact SHA-256 before publishing and refuses to build if any secret is missing. If the original keystore is ever lost, Android will not allow installing a newly signed APK over `v1.0.0`; users must uninstall once and install fresh under the new key.

Optionally set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as repo secrets so offline background sync is baked into `BuildConfig`.

## Release steps

`versionCode` and `versionName` live in one place: `defaultConfig` in `android/app/build.gradle.kts`. Always bump both together so the Settings check and the in-app APK updater stay in sync.

1. **Bump both versions** in `android/app/build.gradle.kts`:
   - Increment `versionCode` by `1` (never reuse or decrease).
   - Bump `versionName` using semver (e.g. `1.0.0` → `1.0.1` or `1.1.0`).
2. **Commit** the version bump to `main`.
3. **Tag and push**:
   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

The `Release Android APK` workflow (`.github/workflows/release-android.yml`) will verify that the tag matches `v$versionName`, build and sign `app-release.apk`, verify the signing certificate SHA-256, and publish the GitHub Release with `app-release.apk` attached.
