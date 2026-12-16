import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Download,
  Fingerprint,
  Gem,
  GitFork,
  History,
  Layers,
  Lock,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useAuth, useTheme } from '../../app/providers';
import { usePwaInstall } from '../../app/pwaInstall';
import { FluxLines } from '../../components/ui/FluxLines';

const ANDROID_APK_URL =
  'https://github.com/justcooking/IdeaMine/releases/latest/download/app-release.apk';
const RELEASES_URL = 'https://github.com/justcooking/IdeaMine/releases';

export function LandingPage() {
  const { session, loading } = useAuth();
  const { resolvedTheme } = useTheme();
  const { canInstall, isInstalled, installing, promptInstall } = usePwaInstall();

  if (!loading && session) {
    return <Navigate to="/ideas" replace />;
  }

  return (
    <div className="min-h-screen bg-[#ededec] dark:bg-[#0e0e10] text-[#141414] dark:text-[#f4f4f2]">
      {/* Floating Dark Pill Navigation */}
      <header className="sticky top-4 z-40 mx-auto max-w-4xl px-4">
        <nav className="flex h-12 items-center justify-between rounded-full bg-[#141414] dark:bg-[#1b1b1e] px-4 text-white shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-white/10">
          <Link to="/" className="flex items-center gap-2 pl-1">
            <Gem className="h-4 w-4 text-[#b4a7ff]" strokeWidth={1.75} />
            <span className="font-editorial text-base font-medium tracking-tight">
              IdeaMine
            </span>
          </Link>

          <div className="hidden sm:flex items-center gap-6 text-xs font-medium text-zinc-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#recall" className="hover:text-white transition-colors">
              Memory Recall
            </a>
            <a href="#download" className="hover:text-white transition-colors">
              Get the App
            </a>
            <a href="#ownership" className="hover:text-white transition-colors">
              Privacy
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/login?mode=register"
              className="rounded-full bg-[#b4a7ff] px-3.5 py-1.5 text-xs font-semibold text-[#141414] hover:bg-[#c5bbff] transition-colors"
            >
              Open Vault
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section with calm FluxLines backdrop */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <FluxLines
            colors={
              resolvedTheme === 'dark'
                ? ['#b4a7ff', '#7c69ef', '#d4ccff']
                : ['#7c69ef', '#525252', '#b4a7ff']
            }
            speed={0.2}
            scale={2.2}
            turbulence={0.45}
            fluidity={0.28}
            rimWidth={0.24}
            sharpness={2.2}
            shimmer={0.65}
            glow={2}
            lineWidth={1.1}
            flowDirection="down"
            opacity={resolvedTheme === 'dark' ? 0.72 : 0.55}
            mouseInteraction
            mouseStrength={0.65}
            mouseRadius={0.35}
            mouseDampening={0.3}
            clickSwirl={false}
            intro={false}
            lightMode={resolvedTheme === 'light'}
            transparent
          />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#ededec] dark:from-[#0e0e10] to-transparent" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-6 pt-16 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-editorial text-4xl sm:text-5xl leading-[1.08] font-normal tracking-tight text-[#141414] dark:text-[#f4f4f2]">
              Keep every good idea in one place
            </h1>
            <p className="text-base text-[#525252] dark:text-[#a1a1aa] max-w-md leading-relaxed">
              Write down thoughts as they come to you, add notes and links later, and find them
              whenever you need them.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login?mode=register"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#141414] dark:bg-[#f4f4f2] px-6 text-sm font-medium text-white dark:text-[#141414] hover:opacity-90 transition-opacity"
              >
                <span>Start your vault</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <a
                href="#download"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#18181b] px-5 text-sm font-medium text-[#141414] dark:text-[#f4f4f2] hover:bg-white/80 dark:hover:bg-[#222226] transition-colors"
              >
                <Download className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
                <span>Download App</span>
              </a>
            </div>

            <p className="font-mono-meta text-xs text-[#737373] dark:text-[#71717a]">
              Private account. Works on Web, Desktop &amp; Android.
            </p>
          </div>

          {/* Right: Dark Vault Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-[24px] bg-[#141414] p-6 sm:p-7 text-white shadow-[0_20px_50px_rgba(0,0,0,0.16)] border border-white/10 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <Gem className="h-4 w-4 text-[#b4a7ff]" strokeWidth={1.6} />
                  <span className="text-xs font-medium text-zinc-300">Quick Note</span>
                </div>
                <kbd className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono-meta text-[11px] text-zinc-400">
                  ⌘K
                </kbd>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="font-editorial text-lg font-medium text-white">
                    Family recipe book &amp; stories
                  </p>
                  <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
                    Collect handwritten family recipes, attach photos, and add little stories behind
                    each dish whenever they come to mind.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#b4a7ff]/20 px-2.5 py-0.5 text-[11px] text-[#c5bbff]">
                      Exploring
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-zinc-300">
                      #family
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-zinc-300">
                      #recipes
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1c1c20] px-4 py-3">
                  <div className="flex items-center gap-2.5 text-xs text-zinc-400">
                    <Search className="h-3.5 w-3.5 text-[#b4a7ff]" strokeWidth={1.5} />
                    <span>&ldquo;that recipe book idea I wrote down...&rdquo;</span>
                  </div>
                  <span className="rounded-full bg-[#b4a7ff] px-2.5 py-0.5 text-[11px] font-medium text-[#141414]">
                    Found it
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Bento Showcase */}
      <section id="features" className="mx-auto max-w-5xl px-6 py-16 space-y-10">
        <div className="text-center max-w-xl mx-auto space-y-3">
          <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight">
            Made for keeping ideas
          </h2>
          <p className="text-sm text-[#525252] dark:text-[#a1a1aa]">
            There are no due dates or task checklists here. Just a place to save thoughts until
            you want to work on them.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-[20px] border border-black/8 dark:border-white/10 bg-[#f6f6f5] dark:bg-[#161618] p-6 space-y-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141414] text-white dark:bg-white dark:text-[#141414]">
              <History className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="font-editorial text-xl font-medium">Keep your original note</h3>
            <p className="text-sm text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
              Add new updates, links, and photos over time while keeping what you first wrote
              intact.
            </p>
          </div>

          <div className="rounded-[20px] border border-black/8 dark:border-white/10 bg-[#141414] text-white p-6 space-y-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b4a7ff] text-[#141414]">
              <Layers className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="font-editorial text-xl font-medium">Group things your way</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Sort ideas by topic, add tags, or group related notes together into collections
              whenever you feel like it.
            </p>
          </div>

          <div className="rounded-[20px] border border-black/8 dark:border-white/10 bg-[#f6f6f5] dark:bg-[#161618] p-6 space-y-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141414] text-white dark:bg-white dark:text-[#141414]">
              <GitFork className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="font-editorial text-xl font-medium">Link related ideas</h3>
            <p className="text-sm text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
              Connect ideas that belong together and view them on a simple map.
            </p>
          </div>
        </div>
      </section>

      {/* Memory Recall Spotlight */}
      <section id="recall" className="mx-auto max-w-3xl px-6 py-16 text-center space-y-6">
        <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight">
          Find an idea even when you forget what you called it
        </h2>
        <p className="text-sm text-[#525252] dark:text-[#a1a1aa] max-w-lg mx-auto">
          Just describe what you remember in your own words. IdeaMine searches your notes and
          helps you find the right one.
        </p>

        <div className="mx-auto max-w-xl rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#161618] px-5 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.05)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-[#525252] dark:text-[#a1a1aa] truncate">
            <Compass className="h-4 w-4 text-[#7c69ef] shrink-0" strokeWidth={1.5} />
            <span className="truncate">
              &ldquo;Something I wrote a few months ago about a family recipe book...&rdquo;
            </span>
          </div>
          <Link
            to="/login"
            className="shrink-0 rounded-full bg-[#141414] dark:bg-[#f4f4f2] px-4 py-1.5 text-xs font-medium text-white dark:text-[#141414]"
          >
            Try Search
          </Link>
        </div>
      </section>

      {/* Download & Install App */}
      <section id="download" className="mx-auto max-w-5xl px-6 py-14 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-3">
          <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight">
            Take IdeaMine everywhere
          </h2>
          <p className="text-sm text-[#525252] dark:text-[#a1a1aa]">
            Capture ideas from your phone or desktop in seconds. Everything stays synced to your
            vault and updates automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Android Native App Card */}
          <div className="rounded-[24px] bg-[#141414] text-white p-7 border border-white/10 shadow-[0_16px_40px_rgba(0,0,0,0.14)] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b4a7ff] text-[#141414]">
                  <Smartphone className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono-meta text-[11px] text-zinc-300">
                  Android · v{__APP_VERSION__}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-editorial text-2xl font-medium">IdeaMine for Android</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Built for fast capture on the go, with offline queue support and automatic live
                  updates.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-zinc-300 pt-1">
                <li className="flex items-center gap-2">
                  <Share2 className="h-3.5 w-3.5 text-[#b4a7ff] shrink-0" strokeWidth={1.5} />
                  <span>Share links and text from any app straight to your vault</span>
                </li>
                <li className="flex items-center gap-2">
                  <Fingerprint className="h-3.5 w-3.5 text-[#b4a7ff] shrink-0" strokeWidth={1.5} />
                  <span>Biometric lock &amp; home-screen Quick Capture widget</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={ANDROID_APK_URL}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#b4a7ff] px-5 text-xs font-semibold text-[#141414] hover:bg-[#c5bbff] transition-colors"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Download Android APK</span>
              </a>
              <a
                href={RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-zinc-400 hover:text-white transition-colors"
              >
                All releases →
              </a>
            </div>
          </div>

          {/* Web & Desktop PWA Card */}
          <div className="rounded-[24px] border border-black/8 dark:border-white/10 bg-[#f6f6f5] dark:bg-[#161618] p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#141414] text-white dark:bg-white dark:text-[#141414]">
                  <Gem className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <span className="rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#1e1e22] px-3 py-1 font-mono-meta text-[11px] text-[#525252] dark:text-zinc-300">
                  Web · iOS · Desktop
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-editorial text-2xl font-medium">Install from Browser</h3>
                <p className="text-xs text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
                  Use IdeaMine as a standalone desktop or iPhone app with zero downloads—right from
                  your browser.
                </p>
              </div>

              <p className="text-xs text-[#525252] dark:text-[#a1a1aa] leading-relaxed pt-1">
                On iPhone or iPad, tap <strong>Share → Add to Home Screen</strong> in Safari. On
                Chrome or Edge, click install below or use the install icon in your address bar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {isInstalled ? (
                <div className="inline-flex h-10 items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#1e1e22] px-4 text-xs font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.6} />
                  <span>Installed on this device</span>
                </div>
              ) : canInstall ? (
                <button
                  type="button"
                  disabled={installing}
                  onClick={() => void promptInstall()}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#141414] dark:bg-[#f4f4f2] px-5 text-xs font-semibold text-white dark:text-[#141414] hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{installing ? 'Installing...' : 'Install Web App'}</span>
                </button>
              ) : (
                <Link
                  to="/login?mode=register"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#141414] dark:bg-[#f4f4f2] px-5 text-xs font-semibold text-white dark:text-[#141414] hover:opacity-90 transition-opacity"
                >
                  <span>Open Web App</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Ownership */}
      <section id="ownership" className="mx-auto max-w-5xl px-6 py-12">
        <div className="rounded-[24px] border border-black/8 dark:border-white/10 bg-[#e4e4e2] dark:bg-[#161618] p-8 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-1 space-y-2">
            <h3 className="font-editorial text-2xl font-medium">Your notes stay yours</h3>
            <p className="text-xs text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
              Everything you write is private to your account, and you can download a copy anytime.
            </p>
          </div>
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white/75 dark:bg-[#1e1e22] p-4 space-y-1.5">
              <Lock className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
              <p className="text-xs font-medium">Completely private</p>
              <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa]">
                Only you can see your ideas and notes
              </p>
            </div>
            <div className="rounded-2xl bg-white/75 dark:bg-[#1e1e22] p-4 space-y-1.5">
              <ShieldCheck className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
              <p className="text-xs font-medium">Safe file storage</p>
              <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa]">
                Attach photos and documents privately
              </p>
            </div>
            <div className="rounded-2xl bg-white/75 dark:bg-[#1e1e22] p-4 space-y-1.5">
              <Download className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
              <p className="text-xs font-medium">Save a copy anytime</p>
              <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa]">
                Download or restore your vault in one click
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-5xl px-6 py-10 border-t border-black/8 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#737373] dark:text-[#71717a]">
        <div className="flex items-center gap-2">
          <Gem className="h-3.5 w-3.5 text-[#7c69ef]" strokeWidth={1.5} />
          <span className="font-medium text-[#141414] dark:text-[#f4f4f2]">IdeaMine</span>
          <span>— Capture. Organise. Develop. Connect. Preserve.</span>
        </div>
        <div className="flex items-center gap-5">
          <a href="#download" className="hover:text-[#141414] dark:hover:text-white">
            Download App
          </a>
          <Link to="/login" className="hover:text-[#141414] dark:hover:text-white">
            Sign in to Vault →
          </Link>
        </div>
      </footer>
    </div>
  );
}
