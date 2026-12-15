import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Fingerprint,
  Monitor,
  Moon,
  RefreshCw,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth, useTheme, useToast } from '../../app/providers';
import { usePwaInstall } from '../../app/pwaInstall';
import { supabase } from '../../lib/supabase';
import {
  getNativePendingSyncCount,
  isNativeAndroidApp,
  isNativeBiometricAvailable,
  isNativeBiometricLockEnabled,
  setNativeBiometricLockEnabled,
  triggerNativeSync,
} from '../../lib/nativeBridge';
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
  const { canInstall, isInstalled, installing, promptInstall } = usePwaInstall();
  const navigate = useNavigate();

  const nativeApp = isNativeAndroidApp();
  const biometricAvailable = nativeApp && isNativeBiometricAvailable();
  const [biometricEnabled, setBiometricEnabled] = useState<boolean>(() =>
    nativeApp ? isNativeBiometricLockEnabled() : false
  );
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() =>
    nativeApp ? getNativePendingSyncCount() : 0
  );

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [exporting, setExporting] = useState<'json' | 'markdown' | null>(null);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleToggleBiometric = () => {
    const next = !biometricEnabled;
    setNativeBiometricLockEnabled(next);
    setBiometricEnabled(next);
    showToast(
      next ? 'Biometric vault lock enabled.' : 'Biometric vault lock disabled.',
      'success'
    );
  };

  const handleNativeSync = () => {
    triggerNativeSync();
    window.setTimeout(() => {
      setPendingSyncCount(getNativePendingSyncCount());
    }, 800);
    showToast('Syncing offline ideas...', 'info');
  };

  const handleInstallApp = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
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

      if (error) throw error;
      await refreshProfile();
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeSelect = async (next: ThemePreference) => {
    setTheme(next);
    if (!user) return;
    await supabase
      .from('profiles')
      .update({ theme_preference: next })
      .eq('id', user.id);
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
      const skippedNote = res.skipped > 0 ? ` (${res.skipped} duplicate skipped)` : '';
      showToast(
        `Imported ${res.ideas} ${res.ideas === 1 ? 'idea' : 'ideas'}, ${res.collections} collections, ${res.entries} entries, and ${res.relationships} links${skippedNote}.`,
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
        <h1 className="font-editorial text-[28px] leading-[1.15] font-normal text-ink">
          Settings
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage your vault appearance, profile, exports, and account
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-[16px] border border-hairline bg-card p-6">
        <h2 className="text-sm font-medium text-ink">Appearance</h2>
        <p className="mt-1 text-xs text-ink-muted">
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
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-strong text-ink-secondary hover:bg-raised'
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Native Android App Controls */}
      {nativeApp && (
        <section className="rounded-[16px] border border-hairline bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-accent" strokeWidth={1.5} />
            <h2 className="text-sm font-medium text-ink">Android Vault Security &amp; Sync</h2>
          </div>

          {biometricAvailable && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-hairline bg-surface px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink">Biometric Vault Lock</p>
                <p className="text-xs text-ink-muted">
                  Require fingerprint, face, or device PIN when returning to IdeaMine
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={biometricEnabled}
                onClick={handleToggleBiometric}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer',
                  biometricEnabled ? 'bg-accent' : 'bg-raised'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                    biometricEnabled ? 'translate-x-6' : 'translate-x-1'
                  )}
                />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 rounded-xl border border-hairline bg-surface px-4 py-3">
            <div>
              <p className="text-sm font-medium text-ink">Offline Capture Outbox</p>
              <p className="text-xs text-ink-muted">
                {pendingSyncCount === 0
                  ? 'All widget and share-sheet captures are synced.'
                  : `${pendingSyncCount} offline ${pendingSyncCount === 1 ? 'idea' : 'ideas'} waiting to sync.`}
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={handleNativeSync}>
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Sync Now</span>
            </Button>
          </div>
        </section>
      )}

      {/* Profile */}
      <section className="rounded-[16px] border border-hairline bg-card p-6">
        <h2 className="text-sm font-medium text-ink">Profile</h2>
        <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
          <Input label="Email" value={user?.email ?? ''} disabled />
          <Input
            label="Display Name"
            placeholder="Your name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <Button type="submit" loading={savingProfile}>
            Save Profile
          </Button>
        </form>
      </section>

      {/* Data Ownership: Export & Import */}
      <section className="rounded-[16px] border border-hairline bg-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-medium text-ink">Data Ownership: Export &amp; Import</h2>
          <p className="mt-1 text-xs text-ink-muted">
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

      {/* Install App (PWA) - hidden inside native Android shell */}
      {!nativeApp && (
        <section className="rounded-[16px] border border-hairline bg-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-accent" strokeWidth={1.5} />
            <h2 className="text-sm font-medium text-ink">Install App</h2>
          </div>
          <p className="text-xs text-ink-muted">
            Install IdeaMine on your phone or desktop to open it like a native app and share links
            directly into your vault.
          </p>
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.5} />
              <span>IdeaMine is installed on this device</span>
            </div>
          ) : canInstall ? (
            <Button variant="secondary" loading={installing} onClick={handleInstallApp}>
              <Smartphone className="h-4 w-4" strokeWidth={1.5} />
              <span>Install IdeaMine</span>
            </Button>
          ) : (
            <p className="text-xs text-ink-secondary">
              On iPhone/iPad: tap <strong>Share → Add to Home Screen</strong> in Safari. On
              Android/Chrome/Edge: use the <strong>Install</strong> option in your browser menu.
            </p>
          )}
        </section>
      )}

      {/* Danger Zone */}
      <section className="rounded-[16px] border border-danger/25 bg-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-medium text-danger">
            Delete Account
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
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
          <p className="text-sm text-ink-secondary">
            Consider exporting your vault first. To confirm permanent deletion, type{' '}
            <code className="font-mono-meta font-medium text-ink">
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
