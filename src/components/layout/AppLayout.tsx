import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Archive,
  Clock,
  FolderKanban,
  Gem,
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
  X,
} from 'lucide-react';
import { useAuth, useTheme } from '../../app/providers';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { QuickCaptureModal } from '../../features/ideas/QuickCaptureModal';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const mainNav: NavItem[] = [
  { to: '/ideas', label: 'All Ideas', icon: Lightbulb },
  { to: '/recent-added', label: 'Recently Added', icon: Sparkles },
  { to: '/recent-updated', label: 'Recently Updated', icon: Clock },
  { to: '/favourites', label: 'Favourites', icon: Star },
];

const orgNav: NavItem[] = [
  { to: '/collections', label: 'Collections', icon: Layers },
  { to: '/categories', label: 'Categories', icon: FolderKanban },
  { to: '/tags', label: 'Tags', icon: Tag },
];

const otherNav: NavItem[] = [
  { to: '/archived', label: 'Archived', icon: Archive },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user, profile, signOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);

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
    navigate('/login');
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const renderSection = (title: string | null, items: NavItem[]) => (
    <div className="space-y-0.5">
      {title && (
        <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          {title}
        </p>
      )}
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800/80 dark:text-zinc-50'
                : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-100'
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 px-3 py-4">
      <div>
        <div className="flex items-center justify-between px-2 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Gem className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              IdeaMine
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 px-1">
          <Button className="w-full justify-between" onClick={openQuickCapture}>
            <span className="inline-flex items-center gap-2">
              <Plus className="h-4 w-4" />
              <span>New Idea</span>
            </span>
            <kbd className="hidden sm:inline rounded bg-blue-500/30 px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </Button>
        </div>

        <nav className="space-y-2">
          {renderSection(null, mainNav)}
          {renderSection('Organisation', orgNav)}
          {renderSection('Other', otherNav)}
        </nav>
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 space-y-2">
        <div className="flex items-center justify-between px-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
              {profile?.display_name || user?.email?.split('@')[0] || 'Vault Owner'}
            </p>
            <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
            aria-label="Toggle theme"
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-64 max-w-[80vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Gem className="h-4 w-4 text-blue-600" />
            <span className="font-semibold text-sm">IdeaMine</span>
          </div>
          <Button size="sm" onClick={openQuickCapture}>
            <Plus className="h-4 w-4" />
          </Button>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 lg:px-10 max-w-6xl w-full mx-auto">
          <Outlet context={{ openQuickCapture, refreshCounter }} />
        </main>
      </div>

      <QuickCaptureModal
        open={quickCaptureOpen}
        onClose={() => setQuickCaptureOpen(false)}
        onCreated={() => setRefreshCounter((c) => c + 1)}
      />
    </div>
  );
}
