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

const mobileBentoSpaces: NavItem[] = [
  { to: '/favourites', label: 'Favourites', icon: Star },
  { to: '/recent-added', label: 'Recently Added', icon: Sparkles },
  { to: '/recent-updated', label: 'Updated', icon: Clock },
  { to: '/collections', label: 'Collections', icon: Layers },
  { to: '/categories', label: 'Categories', icon: FolderKanban },
  { to: '/tags', label: 'Tags', icon: Tag },
];

const mobileUtilityItems: NavItem[] = [
  { to: '/archived', label: 'Archive', icon: Archive },
  { to: '/trash', label: 'Trash', icon: Trash2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MENU_ROUTES = [
  '/favourites',
  '/recent-added',
  '/recent-updated',
  '/collections',
  '/categories',
  '/tags',
  '/archived',
  '/trash',
  '/settings',
];

export function AppLayout() {
  const { user, profile, signOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  const displayName =
    profile?.display_name || user?.email?.split('@')[0] || 'Vault Owner';
  const avatarInitial = displayName.trim().charAt(0).toUpperCase() || 'I';

  const isMenuRouteActive = MENU_ROUTES.some(
    (route) => location.pathname === route || location.pathname.startsWith(`${route}/`)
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

  // Lock body scroll and listen for Escape when mobile menu sheet is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobileMenuOpen]);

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
    setMobileMenuOpen(false);
    setQuickCaptureOpen(true);
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/');
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const renderDesktopSection = (title: string | null, items: NavItem[]) => (
    <div>
      {title && (
        <p className="px-3 pt-5 pb-1.5 font-mono-meta text-[10px] uppercase tracking-[0.08em] text-ink-muted">
          {title}
        </p>
      )}
      <div className="space-y-0.5">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'group flex h-9 items-center gap-2.5 rounded-xl px-3 text-sm transition-all duration-150',
                isActive
                  ? 'bg-accent-soft text-accent font-medium'
                  : 'text-ink-secondary font-normal hover:bg-raised hover:text-ink'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0 transition-colors',
                    isActive ? 'text-accent' : 'text-ink-muted group-hover:text-ink-secondary'
                  )}
                  strokeWidth={1.6}
                />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </div>
  );

  const desktopSidebar = (
    <div className="flex h-full flex-col justify-between bg-sidebar border-r border-hairline px-3 py-4 overflow-y-auto">
      <div>
        <div className="flex items-center justify-between px-2 pb-4">
          <NavLink to="/ideas" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-accent-pill">
              <Gem className="h-3.5 w-3.5" strokeWidth={1.75} />
            </div>
            <span className="font-editorial text-lg font-medium tracking-tight text-ink">
              IdeaMine
            </span>
          </NavLink>
          <span className="font-mono-meta text-[10px] uppercase tracking-wider text-ink-muted">
            Vault
          </span>
        </div>

        <div className="mb-4 px-0.5" data-tour="new-idea">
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
          <div data-tour="main-nav">{renderDesktopSection(null, mainNav)}</div>
          <div data-tour="org-nav">{renderDesktopSection('Organisation', orgNav)}</div>
          <div data-tour="other-nav">{renderDesktopSection('System', otherNav)}</div>
        </nav>
      </div>

      {/* Compact Profile & Utility Card */}
      <div className="mt-5 rounded-2xl border border-hairline bg-surface p-2.5 space-y-2.5 shadow-[0_2px_8px_rgba(22,21,38,0.04)] dark:shadow-none">
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft font-editorial text-sm font-medium text-accent">
            {avatarInitial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-ink">{displayName}</p>
            <p className="truncate text-[11px] text-ink-muted">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 border-t border-hairline pt-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink transition-colors cursor-pointer"
            aria-label="Toggle theme"
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="flex h-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink transition-colors cursor-pointer"
            aria-label="Guided tour"
            title="Guided tour"
          >
            <Compass className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex h-8 items-center justify-center rounded-lg text-ink-muted hover:bg-danger/10 hover:text-danger transition-colors cursor-pointer"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[252px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {desktopSidebar}
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Clean Mobile Top Bar (no duplicate hamburger icon) */}
        <header className="sticky top-0 z-30 border-b border-hairline bg-sidebar/90 backdrop-blur-md pt-safe lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <NavLink to="/ideas" className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-accent-pill">
                <Gem className="h-3.5 w-3.5" strokeWidth={1.75} />
              </div>
              <span className="font-editorial text-lg font-medium tracking-tight text-ink">
                IdeaMine
              </span>
            </NavLink>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-surface text-ink-secondary hover:bg-raised transition-colors cursor-pointer"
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
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
                  isActive && !mobileMenuOpen
                    ? 'text-accent'
                    : 'text-ink-muted hover:text-ink'
                )
              }
            >
              <Lightbulb className="h-5 w-5" strokeWidth={1.6} />
              <span>Ideas</span>
            </NavLink>

            <NavLink
              to="/rediscover"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
                  isActive && !mobileMenuOpen
                    ? 'text-accent'
                    : 'text-ink-muted hover:text-ink'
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
                className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-canvas shadow-[0_6px_16px_rgba(22,21,38,0.22)] active:scale-95 transition-transform cursor-pointer"
              >
                <Plus className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <NavLink
              to="/graph"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
                  isActive && !mobileMenuOpen
                    ? 'text-accent'
                    : 'text-ink-muted hover:text-ink'
                )
              }
            >
              <GitFork className="h-5 w-5" strokeWidth={1.6} />
              <span>Graph</span>
            </NavLink>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Open spaces menu"
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer',
                mobileMenuOpen || isMenuRouteActive
                  ? 'text-accent'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <Menu className="h-5 w-5" strokeWidth={1.6} />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Bottom-Sheet Bento Menu */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Vault menu"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="relative z-10 w-full max-w-lg rounded-t-[24px] border-t border-x border-strong bg-sidebar px-5 pt-3 pb-5 pb-safe shadow-[0_-12px_40px_rgba(22,21,38,0.18)] animate-sheet-up max-h-[86dvh] overflow-y-auto overscroll-contain">
            {/* Drag Handle */}
            <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-strong" />

            {/* Header */}
            <div className="flex items-center justify-between pb-3.5">
              <div>
                <h2 className="font-editorial text-xl font-medium text-ink">Spaces</h2>
                <p className="text-xs text-ink-muted">Browse your vault &amp; organisation</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-raised text-ink-muted hover:text-ink transition-colors cursor-pointer"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* 2-Column Tactile Bento Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {mobileBentoSpaces.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition-all active:scale-[0.98]',
                      isActive
                        ? 'border-accent/35 bg-accent-soft text-accent shadow-[0_1px_2px_rgba(22,21,38,0.04)]'
                        : 'border-hairline bg-surface text-ink hover:bg-raised/60 shadow-[0_1px_4px_rgba(22,21,38,0.03)] dark:shadow-none'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors',
                          isActive
                            ? 'bg-accent/15 text-accent'
                            : 'bg-raised text-ink-secondary'
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <span className="truncate text-sm font-medium">{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>

            {/* Compact Utility Strip */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {mobileUtilityItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-medium transition-all active:scale-[0.98]',
                      isActive
                        ? 'border-accent/35 bg-accent-soft text-accent'
                        : 'border-hairline bg-surface text-ink-secondary hover:bg-raised/60 hover:text-ink'
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>

            {/* Profile & Account Card */}
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface px-3.5 py-3 shadow-[0_2px_8px_rgba(22,21,38,0.04)] dark:shadow-none">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-editorial text-base font-medium text-accent">
                  {avatarInitial}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{displayName}</p>
                  <p className="truncate text-[11px] text-ink-muted">{user?.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setTourOpen(true);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-raised/60 text-ink-secondary hover:bg-raised hover:text-ink transition-colors cursor-pointer"
                  aria-label="Guided tour"
                  title="Guided tour"
                >
                  <Compass className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-raised/60 text-ink-secondary hover:bg-danger/10 hover:text-danger transition-colors cursor-pointer"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
