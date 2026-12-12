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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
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
        <p className="px-3 pt-6 pb-2 text-xs font-medium text-[#7b7266] dark:text-[#8a847a]">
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
                'flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-150',
                isActive
                  ? 'bg-[#e4e4e2] text-[#141414] font-medium dark:bg-[#222226] dark:text-[#f4f4f2]'
                  : 'text-[#525252] font-normal hover:bg-[#e4e4e2]/60 hover:text-[#141414] dark:text-[#a1a1aa] dark:hover:bg-[#222226]/70 dark:hover:text-[#f4f4f2]'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-[#737373] dark:text-[#71717a]" strokeWidth={1.5} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#f6f6f5] dark:bg-[#141416] border-r border-black/8 dark:border-white/8 px-3 py-4">
      <div>
        <div className="flex items-center justify-between px-2 pb-4">
          <div className="flex items-center gap-2.5">
            <Gem className="h-[18px] w-[18px] text-[#7c69ef] dark:text-[#b4a7ff]" strokeWidth={1.6} />
            <span className="font-editorial text-lg font-medium tracking-tight text-[#141414] dark:text-[#f4f4f2]">
              IdeaMine
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-[#7b7266] hover:bg-[#efe9df] dark:text-[#8a847a] dark:hover:bg-[#262421] lg:hidden cursor-pointer"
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

      <div className="border-t border-[rgba(31,27,22,0.08)] dark:border-[rgba(239,233,222,0.08)] pt-3 space-y-1.5">
        <div className="flex items-center justify-between px-2 py-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[#1f1b16] dark:text-[#efe9de]">
              {profile?.display_name || user?.email?.split('@')[0] || 'Vault Owner'}
            </p>
            <p className="truncate text-[11px] text-[#7b7266] dark:text-[#8a847a]">
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg p-1.5 text-[#7b7266] hover:bg-[#efe9df] hover:text-[#1f1b16] dark:text-[#8a847a] dark:hover:bg-[#262421] dark:hover:text-[#efe9de] transition-colors cursor-pointer"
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
          className="flex h-8 w-full items-center gap-2.5 rounded-lg px-3 text-xs font-normal text-[#5e554a] hover:bg-[#efe9df]/70 hover:text-[#1f1b16] dark:text-[#aaa398] dark:hover:bg-[#262421] dark:hover:text-[#efe9de] transition-colors cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5 text-[#7b7266] dark:text-[#8a847a]" strokeWidth={1.5} />
          <span>Guided Tour</span>
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-8 w-full items-center gap-2.5 rounded-lg px-3 text-xs font-normal text-[#5e554a] hover:bg-[#efe9df]/70 hover:text-[#1f1b16] dark:text-[#aaa398] dark:hover:bg-[#262421] dark:hover:text-[#efe9de] transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5 text-[#7b7266] dark:text-[#8a847a]" strokeWidth={1.5} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#ededec] dark:bg-[#0e0e10] text-[#141414] dark:text-[#f4f4f2]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[248px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-[248px] max-w-[80vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/8 dark:border-white/8 bg-[#f6f6f5]/90 dark:bg-[#141416]/90 backdrop-blur-md px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-[#525252] hover:bg-[#e4e4e2] dark:text-[#a1a1aa] dark:hover:bg-[#222226] cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>
          <div className="flex items-center gap-2">
            <Gem className="h-4 w-4 text-[#7c69ef] dark:text-[#b4a7ff]" strokeWidth={1.6} />
            <span className="font-editorial text-base font-medium">IdeaMine</span>
          </div>
          <Button size="sm" variant="secondary" onClick={openQuickCapture} aria-label="New Idea">
            <Plus className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </header>

        <main className="flex-1 px-6 py-8 sm:px-8 lg:px-10 max-w-6xl w-full mx-auto">
          <Outlet context={{ openQuickCapture, refreshCounter }} />
        </main>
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
