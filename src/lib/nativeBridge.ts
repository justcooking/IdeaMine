interface IdeaMineNativeBridge {
  syncAuth(accessToken: string, refreshToken: string, userId: string): void;
  clearAuth(): void;
  isBiometricAvailable(): boolean;
  isBiometricLockEnabled(): boolean;
  setBiometricLockEnabled(enabled: boolean): void;
  getPendingSyncCount(): number;
  triggerSync(): void;
  getAppVersion?: () => string;
  getAppVersionCode?: () => number;
  exportFile?: (filename: string, content: string, mimeType: string) => boolean;
  checkForApkUpdate?: () => string;
  downloadAndInstallApk?: () => boolean;
  getApkUpdateState?: () => string;
}

export type NativeExportResult = 'saved' | 'failed' | 'unavailable';

export interface NativeApkCheckResult {
  status: 'checking' | 'available' | 'latest' | 'error';
  remoteVersion?: string;
  versionName: string;
  versionCode: number;
  message?: string;
}

export type NativeApkUpdateState =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'available'; remoteVersion: string; versionName?: string; versionCode?: number }
  | { state: 'latest'; versionName?: string; versionCode?: number }
  | { state: 'check_error'; message: string; versionName?: string; versionCode?: number }
  | { state: 'downloading'; percent: number }
  | { state: 'verifying' }
  | { state: 'ready_to_install'; tag: string }
  | { state: 'failed'; message: string };

declare global {
  interface Window {
    IdeaMineNative?: IdeaMineNativeBridge;
  }
}

export function isNativeAndroidApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.IdeaMineNative);
}

export function syncNativeAuth(
  accessToken: string,
  refreshToken: string,
  userId: string
): void {
  try {
    window.IdeaMineNative?.syncAuth(accessToken, refreshToken, userId);
  } catch {
    // Ignore bridge errors in non-native environments
  }
}

export function clearNativeAuth(): void {
  try {
    window.IdeaMineNative?.clearAuth();
  } catch {
    // Ignore bridge errors
  }
}

export function isNativeBiometricAvailable(): boolean {
  try {
    return Boolean(window.IdeaMineNative?.isBiometricAvailable());
  } catch {
    return false;
  }
}

export function isNativeBiometricLockEnabled(): boolean {
  try {
    return Boolean(window.IdeaMineNative?.isBiometricLockEnabled());
  } catch {
    return false;
  }
}

export function setNativeBiometricLockEnabled(enabled: boolean): void {
  try {
    window.IdeaMineNative?.setBiometricLockEnabled(enabled);
  } catch {
    // Ignore bridge errors
  }
}

export function getNativePendingSyncCount(): number {
  try {
    return window.IdeaMineNative?.getPendingSyncCount() ?? 0;
  } catch {
    return 0;
  }
}

export function triggerNativeSync(): void {
  try {
    window.IdeaMineNative?.triggerSync();
  } catch {
    // Ignore bridge errors
  }
}

export function getNativeAppVersion(): { version: string; versionCode: number } | null {
  try {
    const version = window.IdeaMineNative?.getAppVersion?.();
    const versionCode = window.IdeaMineNative?.getAppVersionCode?.();
    if (!version) return null;
    return { version, versionCode: versionCode ?? 0 };
  } catch {
    return null;
  }
}

export function exportNativeFile(
  filename: string,
  content: string,
  mimeType: string
): NativeExportResult {
  if (
    typeof window === 'undefined' ||
    typeof window.IdeaMineNative?.exportFile !== 'function'
  ) {
    return 'unavailable';
  }
  try {
    return window.IdeaMineNative.exportFile(filename, content, mimeType)
      ? 'saved'
      : 'failed';
  } catch {
    return 'failed';
  }
}

export function hasNativeApkUpdater(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.IdeaMineNative?.checkForApkUpdate === 'function' &&
    typeof window.IdeaMineNative?.downloadAndInstallApk === 'function' &&
    typeof window.IdeaMineNative?.getApkUpdateState === 'function'
  );
}

export function checkNativeApkUpdate(): NativeApkCheckResult | null {
  if (
    typeof window === 'undefined' ||
    typeof window.IdeaMineNative?.checkForApkUpdate !== 'function'
  ) {
    return null;
  }
  try {
    const raw = window.IdeaMineNative.checkForApkUpdate();
    const parsed = JSON.parse(raw) as Partial<NativeApkCheckResult>;
    if (
      parsed.status !== 'checking' &&
      parsed.status !== 'available' &&
      parsed.status !== 'latest' &&
      parsed.status !== 'error'
    ) {
      return null;
    }
    return {
      status: parsed.status,
      remoteVersion: typeof parsed.remoteVersion === 'string' ? parsed.remoteVersion : undefined,
      versionName: typeof parsed.versionName === 'string' ? parsed.versionName : '',
      versionCode: typeof parsed.versionCode === 'number' ? parsed.versionCode : 0,
      message: typeof parsed.message === 'string' ? parsed.message : undefined,
    };
  } catch {
    return null;
  }
}

export function downloadAndInstallNativeApk(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.IdeaMineNative?.downloadAndInstallApk !== 'function'
  ) {
    return false;
  }
  try {
    return Boolean(window.IdeaMineNative.downloadAndInstallApk());
  } catch {
    return false;
  }
}

export function getNativeApkUpdateState(): NativeApkUpdateState {
  if (
    typeof window === 'undefined' ||
    typeof window.IdeaMineNative?.getApkUpdateState !== 'function'
  ) {
    return { state: 'idle' };
  }
  try {
    const raw = window.IdeaMineNative.getApkUpdateState();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    switch (parsed.state) {
      case 'checking':
        return { state: 'checking' };
      case 'available':
        return {
          state: 'available',
          remoteVersion: typeof parsed.remoteVersion === 'string' ? parsed.remoteVersion : '',
          versionName: typeof parsed.versionName === 'string' ? parsed.versionName : undefined,
          versionCode: typeof parsed.versionCode === 'number' ? parsed.versionCode : undefined,
        };
      case 'latest':
        return {
          state: 'latest',
          versionName: typeof parsed.versionName === 'string' ? parsed.versionName : undefined,
          versionCode: typeof parsed.versionCode === 'number' ? parsed.versionCode : undefined,
        };
      case 'check_error':
        return {
          state: 'check_error',
          message:
            typeof parsed.message === 'string'
              ? parsed.message
              : 'Could not check for updates right now.',
          versionName: typeof parsed.versionName === 'string' ? parsed.versionName : undefined,
          versionCode: typeof parsed.versionCode === 'number' ? parsed.versionCode : undefined,
        };
      case 'downloading':
        return {
          state: 'downloading',
          percent: typeof parsed.percent === 'number' ? parsed.percent : -1,
        };
      case 'verifying':
        return { state: 'verifying' };
      case 'ready_to_install':
        return {
          state: 'ready_to_install',
          tag: typeof parsed.tag === 'string' ? parsed.tag : '',
        };
      case 'failed':
        return {
          state: 'failed',
          message:
            typeof parsed.message === 'string'
              ? parsed.message
              : 'Download failed. Try again.',
        };
      default:
        return { state: 'idle' };
    }
  } catch {
    return { state: 'idle' };
  }
}
