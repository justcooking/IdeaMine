# IdeaMine — Personal Idea Vault

A private, distraction-free personal repository to **Capture, Organise, Develop, Connect, and Preserve** ideas across technology, research, business, and personal projects.

> **Never let an interesting idea get lost.**

| Platform | Download / Access |
| :--- | :--- |
| **Android App** | [**Download Latest APK**](https://github.com/justcooking/IdeaMine/releases/latest/download/app-release.apk) · [All Releases](https://github.com/justcooking/IdeaMine/releases) |
| **Web / Desktop / iOS (PWA)** | `ideamine.nejadihsan.me` |

## IdeaMine for Android

IdeaMine ships with a companion Android app (`me.nejadihsan.ideamine`) built for fast capture on the go while staying in full parity with the web vault:

- **Live Auto-Updates & Offline Fallback:** Loads the latest UI from `ideamine.nejadihsan.me` and falls back to the bundled web assets when offline, with swipe-down pull-to-refresh.
- **Offline Outbox & Background Sync:** Captures saved offline are queued locally in a **Room** database and synced automatically via **WorkManager** once reconnected.
- **Share Sheet Capture:** Share links or text from any app directly into your vault through a Jetpack Compose overlay.
- **Quick Capture Widget:** Add the home-screen widget for one-tap idea capture.
- **Biometric Vault Lock:** Optional fingerprint/face lock configurable from **Settings**.

### Installing the App
- **Android:** [**Download the latest APK**](https://github.com/justcooking/IdeaMine/releases/latest/download/app-release.apk) from [GitHub Releases](https://github.com/justcooking/IdeaMine/releases). You can also check for updates directly inside **Settings** in the app.
- **Desktop / iOS (PWA):** Open `ideamine.nejadihsan.me` and install it as a standalone app from Chrome/Edge, or tap **Share → Add to Home Screen** in Safari.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Tiptap, DOMPurify, Lucide Icons
- **Android:** Kotlin, WebView shell, Jetpack Compose (Share Sheet overlay), Room, WorkManager, BiometricPrompt
- **Backend & Auth:** Supabase (PostgreSQL, Row Level Security, Storage, Edge Functions)
- **Deployment:** Vercel

## Core Features
- **Quick Capture (`Ctrl/Cmd + K`):** Capture an idea in seconds with only a title required; `Ctrl/Cmd + Enter` saves immediately.
- **Organisation:** 9 default categories + custom categories, reusable `#tags`, many-to-many **Collections**, Favourites, Archive, and optional statuses.
- **Idea Evolution:** Rich-text notes (Tiptap + DOMPurify), chronological **Development Log** (kept separate from the original idea), **References**, **Decision History**, and private **Storage Attachments** (up to 10 MB).
- **Search & Discovery:** PostgreSQL full-text search across titles, notes, development entries, tags, and references, plus **Memory Recall** (natural-language matching via Supabase Edge Function + local fuzzy fallback).
- **Connections & Idea Graph:** Bidirectional idea linking with an interactive SVG **Idea Graph** (`/graph`).
- **Data Ownership:** Single-idea and full-vault export in **JSON** and **Markdown**, plus full account + storage deletion.

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and add your Supabase project URL and anon/publishable key:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

3. **Run Supabase SQL migrations**
   Execute the files in `supabase/migrations/` in order (`0001` through `0006`) in the Supabase SQL Editor.

4. **Start development server**
   ```bash
   npm run dev
   ```

## Optional Edge Functions (Supabase CLI)
- `supabase functions deploy ai-recall` (set `GEMINI_API_KEY` secret for AI Memory Recall)
- `supabase functions deploy delete-account` (for self-service account + storage deletion)

## Deploying to Vercel
1. Push to GitHub and import the repository in [Vercel](https://vercel.com).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Environment Variables.
3. Deploy — `vercel.json` handles SPA routing and security headers automatically.
4. Add your production Vercel URL to Supabase **Authentication → URL Configuration → Redirect URLs**.
