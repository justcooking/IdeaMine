import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Monitor, Moon, Smartphone, Sun, Trash2, Upload } from 'lucide-react';
import { useAuth, useTheme, useToast } from '../../app/providers';
import { supabase } from '../../lib/supabase';
import { exportFullVault } from '../../services/export.service';
import { importVaultFile } from '../../services/import.service';
import { cn } from '../../lib/utils';
import type { ThemePreference } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Input';

export function SettingsPage() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [exporting, setExporting] = useState<'json' | 'markdown' | null>(null);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
        }
      );
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('IdeaMine installed.', 'success');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName.trim() || null })
        .eq('id', user.id);

      if (error) {
        showToast(error.message, 'error');
      } else {
        await refreshProfile();
        showToast('Profile updated.', 'success');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeSelect = async (next: ThemePreference) => {
    setTheme(next);
    if (user) {
      await supabase
        .from('profiles')
        .update({ theme_preference: next })
        .eq('id', user.id);
    }
  };

  const handleExport = async (format: 'json' | 'markdown') => {
    setExporting(format);
    try {
      await exportFullVault(format);
      showToast(`Vault exported as ${format.toUpperCase()}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setImporting(true);
    try {
      const res = await importVaultFile(user.id, file);
      showToast(
        `Imported ${res.ideas} ${res.ideas === 1 ? 'idea' : 'ideas'}, ${res.collections} collections, ${res.entries} entries, and ${res.relationships} links.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed.', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== 'DELETE') return;
    setDeletingAccount(true);
    try {
      const { data, error } = await supabase.functions.invoke('delete-account');
      if (error || data?.error) {
        throw new Error(
          data?.error ||
            error?.message ||
            'Account deletion requires deploying the delete-account Edge Function.'
        );
      }
      await signOut();
      showToast('Your account and all vault data have been deleted.', 'info');
      navigate('/login');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  const themeOptions: Array<{
    value: ThemePreference;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-editorial text-[28px] leading-[1.15] font-normal text-[#1f1b16] dark:text-[#efe9de]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#5e554a] dark:text-[#aaa398]">
          Manage your vault appearance, profile, exports, and account
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-6">
        <h2 className="text-sm font-medium">Appearance</h2>
        <p className="mt-1 text-xs text-[#7b7266] dark:text-[#8a847a]">
          Choose how IdeaMine looks on this device
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => handleThemeSelect(value)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer',
                theme === value
                  ? 'border-[#b45309] bg-[#b45309]/10 text-[#92400e] dark:border-[#d97706] dark:bg-[#d97706]/15 dark:text-[#f59e0b]'
                  : 'border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] text-[#5e554a] dark:text-[#aaa398] hover:bg-[#efe9df]/60 dark:hover:bg-[#262421]'
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Profile */}
      <section className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-6">
        <h2 className="text-sm font-medium">Profile</h2>
        <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
          <Input label="Email" value={user?.email ?? ''} disabled />
          <Input
            label="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="How your name appears in the vault"
          />
          <Button type="submit" loading={savingProfile}>
            Save changes
          </Button>
        </form>
      </section>

      {/* Data Ownership: Export & Import */}
      <section className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-6 space-y-4">
        <div>
          <h2 className="text-sm font-medium">Data Ownership: Export &amp; Import</h2>
          <p className="mt-1 text-xs text-[#7b7266] dark:text-[#8a847a]">
            Export your entire IdeaMine vault or import an IdeaMine JSON backup (or Markdown note)
            to seamlessly restore categories, tags, collections, ideas, logs, decisions, references,
            and relationships.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            loading={exporting === 'json'}
            onClick={() => handleExport('json')}
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            <span>Export Vault (JSON)</span>
          </Button>
          <Button
            variant="secondary"
            loading={exporting === 'markdown'}
            onClick={() => handleExport('markdown')}
          >
            <Download className="h-4 w-4" strokeWidth={1.5} />
            <span>Export Vault (Markdown)</span>
          </Button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,.md,.markdown,application/json,text/markdown"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button
            variant="primary"
            loading={importing}
            onClick={() => importInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" strokeWidth={1.5} />
            <span>Import Backup (JSON / MD)</span>
          </Button>
        </div>
      </section>

      {/* Install App (PWA) */}
      <section className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-[#7c69ef]" strokeWidth={1.5} />
          <h2 className="text-sm font-medium">Install App</h2>
        </div>
        <p className="text-xs text-[#7b7266] dark:text-[#8a847a]">
          Install IdeaMine on your phone or desktop to open it like a native app and share links
          directly into your vault.
        </p>
        {installPrompt ? (
          <Button variant="secondary" onClick={handleInstallApp}>
            <Smartphone className="h-4 w-4" strokeWidth={1.5} />
            <span>Install IdeaMine</span>
          </Button>
        ) : (
          <p className="text-xs text-[#5e554a] dark:text-[#aaa398]">
            On iPhone/iPad: tap <strong>Share → Add to Home Screen</strong> in Safari. On
            Android/Chrome/Edge: use the <strong>Install</strong> option in your browser menu.
          </p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="rounded-[16px] border border-[#dc2626]/25 bg-[#fdfbf7] dark:bg-[#1c1a18] p-6 space-y-4">
        <div>
          <h2 className="text-sm font-medium text-[#dc2626] dark:text-[#e5484d]">
            Delete Account
          </h2>
          <p className="mt-1 text-xs text-[#5e554a] dark:text-[#aaa398]">
            Permanently delete your account, all ideas, development logs, and private attachments.
            This action cannot be undone.
          </p>
        </div>
        <Button variant="danger" onClick={() => setDeleteOpen(true)}>
          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          <span>Delete Account</span>
        </Button>
      </section>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setConfirmText('');
        }}
        title="Permanently Delete Account"
        subtitle="All ideas, collections, and private storage attachments will be erased"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5e554a] dark:text-[#aaa398]">
            Consider exporting your vault first. To confirm permanent deletion, type{' '}
            <code className="font-mono-meta font-medium text-[#1f1b16] dark:text-[#efe9de]">
              DELETE
            </code>{' '}
            below.
          </p>
          <Input
            placeholder="Type DELETE to confirm"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setDeleteOpen(false);
                setConfirmText('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={confirmText !== 'DELETE'}
              loading={deletingAccount}
              onClick={handleDeleteAccount}
            >
              Delete Everything
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
