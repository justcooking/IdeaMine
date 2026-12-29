import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Fingerprint,
  Info,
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
  checkNativeApkUpdate,
  downloadAndInstallNativeApk,
  getNativeApkUpdateState,
  getNativeAppVersion,
  getNativePendingSyncCount,
  hasNativeApkUpdater,
  isNativeAndroidApp,
  isNativeBiometricAvailable,
  isNativeBiometricLockEnabled,
  setNativeBiometricLockEnabled,
  triggerNativeSync,
  type NativeApkUpdateState,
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
  const nativeVersion = nativeApp ? getNativeAppVersion() : null;
  const nativeUpdaterAvailable = nativeApp && hasNativeApkUpdater();
  const isOfflineBundle =
    typeof window !== 'undefined' && window.location.hostname === 'appassets.androidplatform.net';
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
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updateState, setUpdateState] = useState<{
    status: 'idle' | 'up-to-date' | 'update-available' | 'error';
    message?: string;
    remoteVersion?: string;
    nativeReleaseUrl?: string;
    nativeReleaseTag?: string;
  }>({ status: 'idle' });

  const [apkProgress, setApkProgress] = useState<NativeApkUpdateState>(() =>
    nativeUpdaterAvailable ? getNativeApkUpdateState() : { state: 'idle' }
  );
  const [checkingApk, setCheckingApk] = useState<boolean>(
    () => apkProgress.state === 'checking'
  );
  const [apkCheckState, setApkCheckState] = useState<{
    status: 'idle' | 'latest' | 'available' | 'error';
    remoteVersion?: string;
    message?: string;
  }>(() => {
    if (apkProgress.state === 'available' && apkProgress.remoteVersion) {
      return { status: 'available', remoteVersion: apkProgress.remoteVersion };
    }
    if (apkProgress.state === 'latest') {
      return { status: 'latest' };
    }
    if (apkProgress.state === 'check_error') {
      return { status: 'error', message: apkProgress.message };
    }
    return { status: 'idle' };
  });
  const apkPollRef = useRef<number | null>(null);

  const stopApkPolling = () => {
    if (apkPollRef.current !== null) {
      window.clearInterval(apkPollRef.current);
      apkPollRef.current = null;
    }
  };

  const applyPolledApkState = (next: NativeApkUpdateState) => {
    setApkProgress(next);
    if (next.state === 'available') {
      setCheckingApk(false);
      setApkCheckState({
        status: 'available',
        remoteVersion: next.remoteVersion,
      });
      stopApkPolling();
    } else if (next.state === 'latest') {
      setCheckingApk(false);
      setApkCheckState({ status: 'latest' });
      stopApkPolling();
    } else if (next.state === 'check_error') {
      setCheckingApk(false);
      setApkCheckState({
        status: 'error',
        message: next.message || 'Could not check for updates right now.',
      });
      stopApkPolling();
    } else if (
      next.state === 'ready_to_install' ||
      next.state === 'failed' ||
      next.state === 'idle'
    ) {
      setCheckingApk(false);
      stopApkPolling();
    }
  };

  const startApkPolling = () => {
    stopApkPolling();
    apkPollRef.current = window.setInterval(() => {
      applyPolledApkState(getNativeApkUpdateState());
    }, 500);
  };

  useEffect(() => {
    if (
      nativeUpdaterAvailable &&
      (apkProgress.state === 'checking' ||
        apkProgress.state === 'downloading' ||
        apkProgress.state === 'verifying')
    ) {
      startApkPolling();
    }
    return () => stopApkPolling();
  }, [nativeUpdaterAvailable]);

  const handleCheckApkUpdate = () => {
    if (!nativeUpdaterAvailable) {
      setApkCheckState({
        status: 'error',
        message: 'Update this Android app once from GitHub Releases to enable in-app updates.',
      });
      return;
    }

    const res = checkNativeApkUpdate();
    if (!res || res.status === 'error') {
      setCheckingApk(false);
      setApkCheckState({
        status: 'error',
        message: res?.message || 'Could not check for updates right now.',
      });
      return;
    }

    if (res.status === 'checking') {
      setCheckingApk(true);
      setApkCheckState({ status: 'idle' });
      const current = getNativeApkUpdateState();
      setApkProgress(current);
      if (current.state === 'checking') {
        startApkPolling();
      } else {
        applyPolledApkState(current);
      }
      return;
    }

    setCheckingApk(false);
    if (res.status === 'available' && res.remoteVersion) {
      setApkCheckState({
        status: 'available',
        remoteVersion: res.remoteVersion,
      });
      setApkProgress(getNativeApkUpdateState());
    } else {
      setApkCheckState({ status: 'latest' });
    }
  };

  const handleDownloadAndInstallApk = () => {
    if (!nativeUpdaterAvailable) return;
    const started = downloadAndInstallNativeApk();
    const current = getNativeApkUpdateState();
    setApkProgress(current);
    if (
      started &&
      current.state !== 'ready_to_install' &&
      current.state !== 'failed'
    ) {
      startApkPolling();
    }
  };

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

  const handleCheckForUpdates = async () => {
    setCheckingUpdates(true);
    try {
      const versionUrl = isOfflineBundle
        ? `https://ideamine.nejadihsan.me/version.json?t=${Date.now()}`
        : `/version.json?t=${Date.now()}`;
      const res = await fetch(versionUrl, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Update check failed (${res.status})`);
      }
      const remote = (await res.json()) as {
        version?: string;
        buildTime?: string;
        commit?: string;
      };

      const webUpdateAvailable =
        isOfflineBundle ||
        (Boolean(remote.buildTime) && remote.buildTime !== __APP_BUILD_TIME__) ||
        (Boolean(remote.commit) && Boolean(__APP_COMMIT__) && remote.commit !== __APP_COMMIT__) ||
        (Boolean(remote.version) && remote.version !== __APP_VERSION__);

      let nativeReleaseUrl: string | undefined;
      let nativeReleaseTag: string | undefined;

      if (nativeApp && nativeVersion) {
        try {
          const ghRes = await fetch(
            'https://api.github.com/repos/justcooking/IdeaMine/releases/latest',
            { cache: 'no-store' }
          );
          if (ghRes.ok) {
            const release = (await ghRes.json()) as { tag_name?: string; html_url?: string };
            const tag = release.tag_name?.trim();
            if (tag && tag.replace(/^v/i, '') !== nativeVersion.version) {
              nativeReleaseTag = tag;
              nativeReleaseUrl = release.html_url;
            }
          }
        } catch {
          // Ignore optional GitHub release check failure
        }
      }

      if (webUpdateAvailable || nativeReleaseTag) {
        const msg = isOfflineBundle
          ? 'Live version is reachable. Reload to switch from offline bundle.'
          : webUpdateAvailable
            ? `New web update available (v${remote.version ?? __APP_VERSION__}${remote.commit ? ` · ${remote.commit}` : ''}).`
            : `New Android APK release ${nativeReleaseTag} is available.`;
        setUpdateState({
          status: 'update-available',
          message: msg,
          remoteVersion: remote.version,
          nativeReleaseUrl,
          nativeReleaseTag,
        });
        showToast(msg, 'info');
      } else {
        setUpdateState({
          status: 'up-to-date',
          message: 'You are on the latest version.',
        });
        showToast('IdeaMine is up to date.', 'success');
      }
    } catch {
      const msg = 'Could not check for updates. Check your internet connection.';
      setUpdateState({ status: 'error', message: msg });
      showToast(msg, 'error');
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleApplyUpdate = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update()));
      }
    } catch {
      // Proceed with reload even if cache cleanup fails
    }

    if (isOfflineBundle) {
      window.location.href = 'https://ideamine.nejadihsan.me/settings';
    } else {
      window.location.reload();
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

  const isApkBusy =
    checkingApk ||
    apkProgress.state === 'checking' ||
    apkProgress.state === 'downloading' ||
    apkProgress.state === 'verifying';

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

      {/* Install App (PWA + Android APK) - hidden inside native Android shell */}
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
          <div className="flex flex-wrap items-center gap-3">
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
            ) : null}
            <a
              href="https://github.com/justcooking/IdeaMine/releases/latest/download/app-release.apk"
              className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-hairline bg-surface px-3.5 text-xs font-medium text-ink hover:bg-card transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
              <span>Download Android APK</span>
            </a>
          </div>
          {!isInstalled && !canInstall && (
            <p className="text-xs text-ink-secondary">
              On iPhone/iPad: tap <strong>Share → Add to Home Screen</strong> in Safari. On
              desktop Chrome/Edge: use the <strong>Install</strong> option in your address bar.
            </p>
          )}
        </section>
      )}

      {/* App & Updates */}
      <section className="rounded-[16px] border border-hairline bg-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-accent" strokeWidth={1.5} />
            <h2 className="text-sm font-medium text-ink">App &amp; Updates</h2>
          </div>
          <span className="rounded-md border border-hairline bg-surface px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
            v{__APP_VERSION__}
            {__APP_COMMIT__ ? ` · ${__APP_COMMIT__}` : ''}
          </span>
        </div>

        {nativeApp && nativeVersion && (
          <div className="rounded-xl border border-hairline bg-surface px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">Android app</p>
                <p className="font-mono text-xs text-ink-muted">
                  v{nativeVersion.version} (build {nativeVersion.versionCode})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {apkProgress.state === 'ready_to_install' ? (
                  <Button size="sm" onClick={handleDownloadAndInstallApk}>
                    <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Install</span>
                  </Button>
                ) : apkCheckState.status === 'available' ? (
                  <Button
                    size="sm"
                    disabled={isApkBusy}
                    onClick={handleDownloadAndInstallApk}
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Download &amp; install</span>
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="secondary"
                  loading={checkingApk || apkProgress.state === 'checking'}
                  disabled={isApkBusy}
                  onClick={handleCheckApkUpdate}
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Check for update</span>
                </Button>
              </div>
            </div>

            {(checkingApk || apkProgress.state === 'checking') && (
              <p className="text-xs text-ink-muted">Checking for updates…</p>
            )}
            {apkProgress.state === 'downloading' && (
              <p className="text-xs text-accent">
                {apkProgress.percent >= 0
                  ? `Downloading… ${apkProgress.percent}%`
                  : 'Downloading…'}
              </p>
            )}
            {apkProgress.state === 'verifying' && (
              <p className="text-xs text-accent">Verifying update…</p>
            )}
            {apkProgress.state === 'failed' && (
              <p className="text-xs text-danger">
                {apkProgress.message || 'Download failed. Try again.'}
              </p>
            )}
            {!isApkBusy &&
              apkProgress.state !== 'failed' &&
              apkCheckState.status === 'latest' && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  You&apos;re on the latest version (v{nativeVersion.version}).
                </p>
              )}
            {!isApkBusy &&
              apkProgress.state !== 'failed' &&
              apkCheckState.status === 'available' &&
              apkCheckState.remoteVersion && (
                <p className="text-xs text-accent">
                  v{apkCheckState.remoteVersion} is available.
                </p>
              )}
            {!isApkBusy &&
              apkProgress.state !== 'failed' &&
              apkCheckState.status === 'error' &&
              apkCheckState.message && (
                <p className="text-xs text-danger">{apkCheckState.message}</p>
              )}
          </div>
        )}

        <div className="space-y-1.5 text-xs text-ink-secondary">
          <p>
            Web build:{' '}
            <span className="text-ink">
              {new Date(__APP_BUILD_TIME__).toLocaleString()}
            </span>
            {nativeApp && (
              <span className="ml-2 rounded bg-surface px-1.5 py-0.5 text-[11px] text-ink-muted">
                {isOfflineBundle ? 'Offline bundle' : 'Live auto-update'}
              </span>
            )}
          </p>
          {nativeVersion && (
            <p>
              Android shell:{' '}
              <span className="font-mono text-ink">
                v{nativeVersion.version} ({nativeVersion.versionCode})
              </span>
            </p>
          )}
        </div>

        {updateState.status !== 'idle' && updateState.message && (
          <p
            className={cn(
              'text-xs',
              updateState.status === 'error'
                ? 'text-danger'
                : updateState.status === 'up-to-date'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-accent'
            )}
          >
            {updateState.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" loading={checkingUpdates} onClick={handleCheckForUpdates}>
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
            <span>Check for updates</span>
          </Button>
          {updateState.status === 'update-available' && (
            <Button onClick={handleApplyUpdate}>
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>Reload to update</span>
            </Button>
          )}
          {updateState.nativeReleaseUrl && updateState.nativeReleaseTag && (
            <a
              href={updateState.nativeReleaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
            >
              <span>Download APK {updateState.nativeReleaseTag}</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
            </a>
          )}
        </div>
      </section>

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
