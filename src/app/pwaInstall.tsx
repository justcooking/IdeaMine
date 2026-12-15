import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  initPwaInstallListener,
  isRunningStandalone,
  subscribeInstallPrompt,
  type BeforeInstallPromptEvent,
} from '../lib/pwaInstall';

const DISMISS_STORAGE_KEY = 'ideamine-install-dismissed-at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isWithinDismissCooldown(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

interface PwaInstallContextValue {
  canInstall: boolean;
  isInstalled: boolean;
  isDismissed: boolean;
  installing: boolean;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  dismissBanner: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue | undefined>(undefined);

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(() =>
    getDeferredInstallPrompt()
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isRunningStandalone());
  const [isDismissed, setIsDismissed] = useState<boolean>(() => isWithinDismissCooldown());
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    initPwaInstallListener();
    setInstallEvent(getDeferredInstallPrompt());

    const unsubscribe = subscribeInstallPrompt((nextEvent) => {
      setInstallEvent(nextEvent);
    });

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallEvent(null);
    };

    const media = window.matchMedia('(display-mode: standalone)');
    const handleDisplayMode = (e: MediaQueryListEvent) => {
      if (e.matches) setIsInstalled(true);
    };

    window.addEventListener('appinstalled', handleInstalled);
    media.addEventListener('change', handleDisplayMode);
    return () => {
      unsubscribe();
      window.removeEventListener('appinstalled', handleInstalled);
      media.removeEventListener('change', handleDisplayMode);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > => {
    if (!installEvent) return 'unavailable';
    setInstalling(true);
    try {
      await installEvent.prompt();
      const { outcome } = await installEvent.userChoice;
      if (outcome === 'accepted') {
        clearDeferredInstallPrompt();
        setInstallEvent(null);
        setIsInstalled(true);
      }
      return outcome;
    } catch {
      return 'unavailable';
    } finally {
      setInstalling(false);
    }
  }, [installEvent]);

  const dismissBanner = useCallback(() => {
    setIsDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo(
    () => ({
      canInstall: Boolean(installEvent) && !isInstalled,
      isInstalled,
      isDismissed,
      installing,
      promptInstall,
      dismissBanner,
    }),
    [installEvent, isInstalled, isDismissed, installing, promptInstall, dismissBanner]
  );

  return (
    <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>
  );
}

export function usePwaInstall(): PwaInstallContextValue {
  const ctx = useContext(PwaInstallContext);
  if (!ctx) throw new Error('usePwaInstall must be used within PwaInstallProvider');
  return ctx;
}
