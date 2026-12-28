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
}

export type NativeExportResult = 'saved' | 'failed' | 'unavailable';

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
