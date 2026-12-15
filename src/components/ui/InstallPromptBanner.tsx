import { Download, Gem, X } from 'lucide-react';
import { usePwaInstall } from '../../app/pwaInstall';
import { useToast } from '../../app/providers';
import { isNativeAndroidApp } from '../../lib/nativeBridge';
import { Button } from './Button';

export function InstallPromptBanner() {
  const { canInstall, isDismissed, installing, promptInstall, dismissBanner } =
    usePwaInstall();
  const { showToast } = useToast();

  if (isNativeAndroidApp() || !canInstall || isDismissed) return null;

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      showToast('IdeaMine installed.', 'success');
    } else if (outcome === 'dismissed') {
      dismissBanner();
    }
  };

  return (
    <div
      role="region"
      aria-label="Install IdeaMine app"
      className="fixed bottom-20 left-4 right-4 lg:bottom-5 lg:right-5 lg:left-auto lg:w-[348px] z-40 rounded-[18px] border border-strong bg-surface/95 backdrop-blur-md p-4 shadow-[0_14px_36px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.5)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-accent-pill">
          <Gem className="h-5 w-5" strokeWidth={1.6} />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-editorial text-base font-medium leading-snug text-ink">
              Install IdeaMine
            </h3>
            <button
              type="button"
              onClick={dismissBanner}
              className="rounded-md p-1 -mr-1 -mt-0.5 text-ink-muted hover:bg-raised hover:text-ink transition-colors cursor-pointer"
              aria-label="Dismiss install prompt"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Add IdeaMine to your device for instant launch, offline access, and direct link
            sharing.
          </p>
          <div className="flex items-center gap-2 pt-2">
            <Button size="sm" loading={installing} onClick={handleInstall}>
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Install App</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={dismissBanner}>
              Not now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
