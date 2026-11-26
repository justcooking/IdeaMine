import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Download,
  Gem,
  GitFork,
  History,
  Layers,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useAuth, useTheme } from '../../app/providers';
import { FluxLines } from '../../components/ui/FluxLines';

export function LandingPage() {
  const { session, loading } = useAuth();
  const { resolvedTheme } = useTheme();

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
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            maskImage: 'linear-gradient(to bottom, black 65%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 65%, transparent 100%)',
          }}
        >
          <FluxLines
            colors={
              resolvedTheme === 'dark'
                ? ['#b4a7ff', '#7c69ef', '#a1a1aa']
                : ['#7c69ef', '#525252', '#b4a7ff']
            }
            speed={0.18}
            scale={1.85}
            turbulence={0.42}
            fluidity={0.32}
            rimWidth={0.22}
            sharpness={2.2}
            shimmer={0.6}
            glow={1.15}
            lineWidth={0.8}
            flowDirection="down"
            opacity={resolvedTheme === 'dark' ? 0.42 : 0.24}
            mouseInteraction
            mouseStrength={0.55}
            mouseRadius={0.35}
            mouseDampening={0.35}
            clickSwirl={false}
            lightMode={resolvedTheme === 'light'}
            transparent
          />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-6 pt-16 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-editorial text-4xl sm:text-5xl leading-[1.08] font-normal tracking-tight text-[#141414] dark:text-[#f4f4f2]">
              Never let an interesting idea get lost
            </h1>
            <p className="text-base text-[#525252] dark:text-[#a1a1aa] max-w-md leading-relaxed">
              A private, distraction-free vault to capture, organise, evolve, and connect your
              thoughts over months and years.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login?mode=register"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#141414] dark:bg-[#f4f4f2] px-6 text-sm font-medium text-white dark:text-[#141414] hover:opacity-90 transition-opacity"
              >
                <span>Start your vault</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <Link
                to="/login"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#18181b] px-6 text-sm font-medium text-[#141414] dark:text-[#f4f4f2] hover:bg-white/80 dark:hover:bg-[#222226] transition-colors"
              >
                <span>Sign in</span>
              </Link>
            </div>

            <p className="font-mono-meta text-xs text-[#737373] dark:text-[#71717a]">
              Private by default · Row-level isolated · JSON &amp; Markdown export
            </p>
          </div>

          {/* Right: Dark Vault Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-[24px] bg-[#141414] p-6 sm:p-7 text-white shadow-[0_20px_50px_rgba(0,0,0,0.16)] border border-white/10 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <Gem className="h-4 w-4 text-[#b4a7ff]" strokeWidth={1.6} />
                  <span className="text-xs font-medium text-zinc-300">Quick Capture</span>
                </div>
                <kbd className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono-meta text-[11px] text-zinc-400">
                  ⌘K
                </kbd>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="font-editorial text-lg font-medium text-white">
                    Local-first spaced repetition audio engine
                  </p>
                  <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
                    Store short audio clips offline, review at adaptive intervals, and link
                    related notes without internet dependency.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#b4a7ff]/20 px-2.5 py-0.5 text-[11px] text-[#c5bbff]">
                      Exploring
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-zinc-300">
                      #audio
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-zinc-300">
                      #local-first
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1c1c20] px-4 py-3">
                  <div className="flex items-center gap-2.5 text-xs text-zinc-400">
                    <Search className="h-3.5 w-3.5 text-[#b4a7ff]" strokeWidth={1.5} />
                    <span>Recall: &ldquo;that audio app I wrote months ago...&rdquo;</span>
                  </div>
                  <span className="rounded-full bg-[#b4a7ff] px-2.5 py-0.5 text-[11px] font-medium text-[#141414]">
                    1 match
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
          <span className="inline-block rounded-full bg-[#b4a7ff]/35 dark:bg-[#b4a7ff]/20 px-3 py-1 text-xs font-medium text-[#141414] dark:text-[#d4ccff]">
            Capture · Organise · Evolve
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight">
            Built for ideas, not task lists
          </h2>
          <p className="text-sm text-[#525252] dark:text-[#a1a1aa]">
            No deadlines, no Kanban clutter, no social feeds. Just a calm place where ideas
            stay intact while they grow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-[20px] border border-black/8 dark:border-white/10 bg-[#f6f6f5] dark:bg-[#161618] p-6 space-y-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141414] text-white dark:bg-white dark:text-[#141414]">
              <History className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="font-editorial text-xl font-medium">Preserve the original</h3>
            <p className="text-sm text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
              Keep your original spark untouched while adding chronological development entries,
              references, and architectural decisions below it.
            </p>
          </div>

          <div className="rounded-[20px] border border-black/8 dark:border-white/10 bg-[#141414] text-white p-6 space-y-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b4a7ff] text-[#141414]">
              <Layers className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="font-editorial text-xl font-medium">Flexible organisation</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Classify with custom categories, cross-link with reusable tags, and group entire
              ecosystems inside multi-idea collections.
            </p>
          </div>

          <div className="rounded-[20px] border border-black/8 dark:border-white/10 bg-[#f6f6f5] dark:bg-[#161618] p-6 space-y-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141414] text-white dark:bg-white dark:text-[#141414]">
              <GitFork className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="font-editorial text-xl font-medium">Visual Idea Graph</h3>
            <p className="text-sm text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
              Connect related ideas bidirectionally and explore your personal knowledge network
              through an interactive relationship graph.
            </p>
          </div>
        </div>
      </section>

      {/* Memory Recall Spotlight */}
      <section id="recall" className="mx-auto max-w-3xl px-6 py-16 text-center space-y-6">
        <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight">
          Find ideas even when you forget their name
        </h2>
        <p className="text-sm text-[#525252] dark:text-[#a1a1aa] max-w-lg mx-auto">
          Describe what you remember in plain language. Memory Recall searches your vault and
          tells you which project or thought it was.
        </p>

        <div className="mx-auto max-w-xl rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#161618] px-5 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.05)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-[#525252] dark:text-[#a1a1aa] truncate">
            <Compass className="h-4 w-4 text-[#7c69ef] shrink-0" strokeWidth={1.5} />
            <span className="truncate">
              &ldquo;Something I wrote last year about offline sync and spaced repetition...&rdquo;
            </span>
          </div>
          <Link
            to="/login"
            className="shrink-0 rounded-full bg-[#141414] dark:bg-[#f4f4f2] px-4 py-1.5 text-xs font-medium text-white dark:text-[#141414]"
          >
            Try Recall
          </Link>
        </div>
      </section>

      {/* Privacy & Ownership */}
      <section id="ownership" className="mx-auto max-w-5xl px-6 py-12">
        <div className="rounded-[24px] border border-black/8 dark:border-white/10 bg-[#e4e4e2] dark:bg-[#161618] p-8 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-1 space-y-2">
            <h3 className="font-editorial text-2xl font-medium">Your vault, your data</h3>
            <p className="text-xs text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
              Every record is isolated at the database layer and exportable in one click.
            </p>
          </div>
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white/75 dark:bg-[#1e1e22] p-4 space-y-1.5">
              <Lock className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
              <p className="text-xs font-medium">PostgreSQL RLS</p>
              <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa]">
                Strict per-user row isolation
              </p>
            </div>
            <div className="rounded-2xl bg-white/75 dark:bg-[#1e1e22] p-4 space-y-1.5">
              <ShieldCheck className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
              <p className="text-xs font-medium">Private Storage</p>
              <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa]">
                Signed-URL file attachments
              </p>
            </div>
            <div className="rounded-2xl bg-white/75 dark:bg-[#1e1e22] p-4 space-y-1.5">
              <Download className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
              <p className="text-xs font-medium">JSON &amp; Markdown</p>
              <p className="text-[11px] text-[#737373] dark:text-[#a1a1aa]">
                Full vault export anytime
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
        <Link to="/login" className="hover:text-[#141414] dark:hover:text-white">
          Sign in to Vault →
        </Link>
      </footer>
    </div>
  );
}
