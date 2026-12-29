import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkNativeApkUpdate,
  downloadAndInstallNativeApk,
  getNativeApkUpdateState,
  hasNativeApkUpdater,
} from '../src/lib/nativeBridge';

describe('nativeBridge APK updater helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports unavailable on standard web or older Android shells', () => {
    vi.stubGlobal('window', {});
    expect(hasNativeApkUpdater()).toBe(false);
    expect(checkNativeApkUpdate()).toBeNull();
    expect(downloadAndInstallNativeApk()).toBe(false);
    expect(getNativeApkUpdateState()).toEqual({ state: 'idle' });

    vi.stubGlobal('window', { IdeaMineNative: {} });
    expect(hasNativeApkUpdater()).toBe(false);
    expect(checkNativeApkUpdate()).toBeNull();
  });

  it('parses non-blocking checkForApkUpdate and progress JSON responses', () => {
    const checkForApkUpdate = vi.fn(() =>
      JSON.stringify({
        status: 'checking',
        started: true,
        versionName: '1.0.0',
        versionCode: 1,
      })
    );
    const downloadAndInstallApk = vi.fn(() => true);
    const getApkUpdateState = vi.fn(() =>
      JSON.stringify({ state: 'downloading', percent: 42 })
    );

    vi.stubGlobal('window', {
      IdeaMineNative: {
        checkForApkUpdate,
        downloadAndInstallApk,
        getApkUpdateState,
      },
    });

    expect(hasNativeApkUpdater()).toBe(true);
    expect(checkNativeApkUpdate()).toEqual({
      status: 'checking',
      remoteVersion: undefined,
      versionName: '1.0.0',
      versionCode: 1,
      message: undefined,
    });
    expect(downloadAndInstallNativeApk()).toBe(true);
    expect(getNativeApkUpdateState()).toEqual({
      state: 'downloading',
      percent: 42,
    });
  });

  it('parses check result states (checking, available, latest, check_error)', () => {
    vi.stubGlobal('window', {
      IdeaMineNative: {
        getApkUpdateState: vi.fn(() => JSON.stringify({ state: 'checking' })),
      },
    });
    expect(getNativeApkUpdateState()).toEqual({ state: 'checking' });

    vi.stubGlobal('window', {
      IdeaMineNative: {
        getApkUpdateState: vi.fn(() =>
          JSON.stringify({
            state: 'available',
            remoteVersion: '1.1.0',
            versionName: '1.0.0',
            versionCode: 1,
          })
        ),
      },
    });
    expect(getNativeApkUpdateState()).toEqual({
      state: 'available',
      remoteVersion: '1.1.0',
      versionName: '1.0.0',
      versionCode: 1,
    });

    vi.stubGlobal('window', {
      IdeaMineNative: {
        getApkUpdateState: vi.fn(() =>
          JSON.stringify({ state: 'latest', versionName: '1.0.0', versionCode: 1 })
        ),
      },
    });
    expect(getNativeApkUpdateState()).toEqual({
      state: 'latest',
      versionName: '1.0.0',
      versionCode: 1,
    });

    vi.stubGlobal('window', {
      IdeaMineNative: {
        getApkUpdateState: vi.fn(() =>
          JSON.stringify({
            state: 'check_error',
            message: 'Could not check for updates right now',
            versionName: '1.0.0',
            versionCode: 1,
          })
        ),
      },
    });
    expect(getNativeApkUpdateState()).toEqual({
      state: 'check_error',
      message: 'Could not check for updates right now',
      versionName: '1.0.0',
      versionCode: 1,
    });
  });

  it('handles ready_to_install, failed, and malformed state payloads safely', () => {
    vi.stubGlobal('window', {
      IdeaMineNative: {
        getApkUpdateState: vi.fn(() =>
          JSON.stringify({ state: 'ready_to_install', tag: 'v1.1.0' })
        ),
      },
    });
    expect(getNativeApkUpdateState()).toEqual({
      state: 'ready_to_install',
      tag: 'v1.1.0',
    });

    vi.stubGlobal('window', {
      IdeaMineNative: {
        getApkUpdateState: vi.fn(() =>
          JSON.stringify({ state: 'failed', message: 'Signature mismatch' })
        ),
      },
    });
    expect(getNativeApkUpdateState()).toEqual({
      state: 'failed',
      message: 'Signature mismatch',
    });

    vi.stubGlobal('window', {
      IdeaMineNative: {
        getApkUpdateState: vi.fn(() => '{bad json'),
      },
    });
    expect(getNativeApkUpdateState()).toEqual({ state: 'idle' });
  });
});
