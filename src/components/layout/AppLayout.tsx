import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Archive,
  Clock,
  Compass,
  FolderKanban,
  Gem,
  GitFork,
  Layers,
  Lightbulb,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth, useTheme } from '../../app/providers';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { QuickCaptureModal } from '../../features/ideas/QuickCaptureModal';
import { GuidedTour } from '../tour/GuidedTour';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const mainNav: NavItem[] = [
  { to: '/ideas', label: 'All Ideas', icon: Lightbulb },
  { to: '/recent-added', label: 'Recently Added', icon: Sparkles },
  { to: '/recent-updated', label: 'Recently Updated', icon: Clock },
  { to: '/favourites', label: 'Favourites', icon: Star },
  { to: '/rediscover', label: 'Rediscover', icon: Compass },
];

const orgNav: NavItem[] = [
  { to: '/collections', label: 'Collections', icon: Layers },
  { to: '/categories', label: 'Categories', icon: FolderKanban },
  { to: '/tags', label: 'Tags', icon: Tag },
  { to: '/graph', label: 'Idea Graph', icon: GitFork },
];

const otherNav: NavItem[] = [
  { to: '/archived', label: 'Archived', icon: Archive },
  { to: '/trash', label: 'Trash', icon: Trash2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user, profile, signOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [shareDraft, setShareDraft] = useState<{
    title?: string;
    description?: string;
    contentText?: string;
  } | null>(null);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [tourOpen, setTourOpen] = useState(
    () => !localStorage.getItem('ideamine-tour-completed')
  );

  // Handle incoming Web Share Target params (?share_title=...&share_text=...&share_url=...)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const shareTitle = params.get('share_title');
    const shareText = params.get('share_text');
    const shareUrl = params.get('share_url');
    if (shareTitle || shareText || shareUrl) {
      const combinedText = [shareText, shareUrl].filter(Boolean).join('\n\n');
      setShareDraft({
        title: shareTitle || (shareUrl ? 'Saved link' : 'Shared idea'),
        contentText: combinedText,
      });
      setQuickCaptureOpen(true);
      navigate(location.pathname, { replace: true });
    }
  }, [location.search, location.pathname, navigate]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickCaptureOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const openQuickCapture = () => {
    setMobileOpen(false);
    setQuickCaptureOpen(true);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const renderSection = (title: string | null, items: NavItem[]) => (
    <div>
      {title && (
        <p className="px-3 pt-6 pb-2 text-xs font-medium text-ink-muted">
          {title}
        </p>
      )}
      <div className="space-y-0.5">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex h-10 lg:h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-150',
                isActive
                  ? 'bg-raised text-ink font-medium'
                  : 'text-ink-secondary font-normal hover:bg-raised/60 hover:text-ink'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-sidebar border-r border-hairline px-3 py-4 pt-safe pb-safe overflow-y-auto">
      <div>
        <div className="flex items-center justify-between px-2 pb-4">
          <div className="flex items-center gap-2.5">
            <Gem className="h-[18px] w-[18px] text-accent" strokeWidth={1.6} />
            <span className="font-editorial text-lg font-medium tracking-tight text-ink">
              IdeaMine
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-ink-muted hover:bg-raised lg:hidden cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="mb-4 px-1" data-tour="new-idea">
          <Button className="w-full justify-between" onClick={openQuickCapture}>
            <span className="inline-flex items-center gap-2">
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              <span>New Idea</span>
            </span>
            <kbd className="hidden sm:inline rounded bg-white/15 dark:bg-black/15 px-1.5 py-0.5 font-mono-meta text-[11px] font-normal">
              ⌘K
            </kbd>
          </Button>
        </div>

        <nav>
          <div data-tour="main-nav">{renderSection(null, mainNav)}</div>
          <div data-tour="org-nav">{renderSection('Organisation', orgNav)}</div>
          <div data-tour="other-nav">{renderSection('Other', otherNav)}</div>
        </nav>
      </div>

      <div className="border-t border-hairline pt-3 mt-4 space-y-1.5">
        <div className="flex items-center justify-between px-2 py-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink">
              {profile?.display_name || user?.email?.split('@')[0] || 'Vault Owner'}
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg p-2 text-ink-muted hover:bg-raised hover:text-ink transition-colors cursor-pointer"
            aria-label="Toggle theme"
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            setTourOpen(true);
          }}
          className="flex h-9 lg:h-8 w-full items-center gap-2.5 rounded-lg px-3 text-xs font-normal text-ink-secondary hover:bg-raised/70 hover:text-ink transition-colors cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
          <span>Guided Tour</span>
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-9 lg:h-8 w-full items-center gap-2.5 rounded-lg px-3 text-xs font-normal text-ink-secondary hover:bg-raised/70 hover:text-ink transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[248px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-[264px] max-w-[82vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 border-b border-hairline bg-sidebar/90 backdrop-blur-md pt-safe lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 -ml-1 text-ink-secondary hover:bg-raised cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </button>
            <NavLink to="/ideas" className="flex items-center gap-2">
              <Gem className="h-4 w-4 text-accent" strokeWidth={1.6} />
              <span className="font-editorial text-base font-medium text-ink">IdeaMine</span>
            </NavLink>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 -mr-1 text-ink-secondary hover:bg-raised cursor-pointer"
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} />
              ) : (
                <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-8 lg:px-10 lg:pb-10 max-w-6xl w-full mx-auto">
          <Outlet context={{ openQuickCapture, refreshCounter }} />
        </main>

        {/* Smartphone Bottom Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 inset-x-0 z-30 border-t border-hairline bg-sidebar/95 backdrop-blur-md pb-safe lg:hidden"
        >
          <div className="grid grid-cols-5 h-16 max-w-md mx-auto items-center px-1">
            <NavLink
              to="/ideas"
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                )
              }
            >
              <Lightbulb className="h-5 w-5" strokeWidth={1.6} />
              <span>Ideas</span>
            </NavLink>

            <NavLink
              to="/rediscover"
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                )
              }
            >
              <Compass className="h-5 w-5" strokeWidth={1.6} />
              <span>Rediscover</span>
            </NavLink>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={openQuickCapture}
                aria-label="Quick capture new idea"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-canvas shadow-[0_6px_16px_rgba(0,0,0,0.18)] active:scale-95 transition-transform cursor-pointer"
              >
                <Plus className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <NavLink
              to="/graph"
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                )
              }
            >
              <GitFork className="h-5 w-5" strokeWidth={1.6} />
              <span>Graph</span>
            </NavLink>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" strokeWidth={1.6} />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>

      <QuickCaptureModal
        open={quickCaptureOpen}
        initialDraft={shareDraft}
        onClose={() => {
          setQuickCaptureOpen(false);
          setShareDraft(null);
        }}
        onCreated={() => setRefreshCounter((c) => c + 1)}
      />

      <GuidedTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
