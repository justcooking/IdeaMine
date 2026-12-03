import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { Button } from '../ui/Button';

export interface TourStep {
  id: string;
  targetSelector: string | null;
  title: string;
  description: string;
  route?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    targetSelector: null,
    title: 'Welcome to IdeaMine',
    description:
      'Your private digital vault for capturing, organising, evolving, and connecting ideas. Let’s take a quick 30-second tour of the main features.',
    route: '/ideas',
  },
  {
    id: 'quick-capture',
    targetSelector: '[data-tour="new-idea"]',
    title: 'Quick Capture (⌘K)',
    description:
      'Record an idea in seconds from anywhere in the app. Only a title is required—categorise or expand it later whenever you like.',
    route: '/ideas',
  },
  {
    id: 'search-recall',
    targetSelector: '[data-tour="search-recall"]',
    title: 'Full-Text Search & Memory Recall',
    description:
      'Search across titles, rich-text notes, tags, development logs, and references. Forgot the title? Use Memory Recall to describe what you remember in plain English.',
    route: '/ideas',
  },
  {
    id: 'filters',
    targetSelector: '[data-tour="filters"]',
    title: 'Filter & Sort Without Clutter',
    description:
      'Slice your vault by Category, Tag, or optional Status, and switch between Grid and List layouts.',
    route: '/ideas',
  },
  {
    id: 'main-nav',
    targetSelector: '[data-tour="main-nav"]',
    title: 'Browse & Rediscover Gems',
    description:
      'Jump between All Ideas, Recently Added, Recently Updated, Favourites, and Rediscover—which surfaces older ideas you haven’t revisited in a while.',
    route: '/ideas',
  },
  {
    id: 'org-nav',
    targetSelector: '[data-tour="org-nav"]',
    title: 'Collections, Categories, Tags & Idea Graph',
    description:
      'Group related ideas into Collections, manage custom Categories and Tags, and explore bidirectional links in the visual Idea Graph.',
    route: '/ideas',
  },
  {
    id: 'other-nav',
    targetSelector: '[data-tour="other-nav"]',
    title: 'Archive, Trash & Data Ownership',
    description:
      'Archive ideas without deleting them, recover deleted ideas from Trash, switch Light/Dark themes, and Export or Import your entire vault in Settings.',
    route: '/ideas',
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface GuidedTourProps {
  open: boolean;
  onClose: () => void;
}

export function GuidedTour({ open, onClose }: GuidedTourProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  const step = TOUR_STEPS[stepIndex];

  const measureTarget = useCallback(() => {
    if (!open || !step?.targetSelector) {
      setRect(null);
      return;
    }
    const el = document.querySelector(step.targetSelector) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setRect(null);
      return;
    }
    const pad = 6;
    setRect({
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    });
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    if (step?.route && location.pathname !== step.route) {
      navigate(step.route);
    }
  }, [open, step, location.pathname, navigate]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(measureTarget, 80);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, stepIndex, measureTarget]);

  const handleFinish = useCallback(() => {
    localStorage.setItem('ideamine-tour-completed', '1');
    setStepIndex(0);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleFinish();
      if (e.key === 'ArrowRight') {
        if (stepIndex < TOUR_STEPS.length - 1) setStepIndex((i) => i + 1);
        else handleFinish();
      }
      if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setStepIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, stepIndex, handleFinish]);

  if (!open || !step) return null;

  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Position popover cleanly without overflowing viewport
  const getPopoverStyle = (): React.CSSProperties => {
    if (!rect || typeof window === 'undefined') {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(360, vw - 32);

    // If target is on the left sidebar (left < 280 and enough space on right)
    if (rect.left < 280 && vw - (rect.left + rect.width) > cardW + 32) {
      return {
        top: Math.min(Math.max(16, rect.top), vh - 240),
        left: rect.left + rect.width + 16,
        width: cardW,
      };
    }

    // Otherwise place below target if room, else above
    const spaceBelow = vh - (rect.top + rect.height);
    if (spaceBelow > 220) {
      return {
        top: rect.top + rect.height + 14,
        left: Math.min(Math.max(16, rect.left), vw - cardW - 16),
        width: cardW,
      };
    }

    return {
      top: Math.max(16, rect.top - 210),
      left: Math.min(Math.max(16, rect.left), vw - cardW - 16),
      width: cardW,
    };
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Guided tour">
      {/* Blurred backdrop around the spotlight cutout using 4-panel blur/dim */}
      {rect ? (
        <>
          {/* Top */}
          <div
            className="fixed left-0 right-0 top-0 bg-black/45 backdrop-blur-[3px] transition-all duration-200"
            style={{ height: rect.top }}
            onClick={handleFinish}
          />
          {/* Bottom */}
          <div
            className="fixed left-0 right-0 bottom-0 bg-black/45 backdrop-blur-[3px] transition-all duration-200"
            style={{ top: rect.top + rect.height }}
            onClick={handleFinish}
          />
          {/* Left */}
          <div
            className="fixed left-0 bg-black/45 backdrop-blur-[3px] transition-all duration-200"
            style={{ top: rect.top, height: rect.height, width: rect.left }}
            onClick={handleFinish}
          />
          {/* Right */}
          <div
            className="fixed right-0 bg-black/45 backdrop-blur-[3px] transition-all duration-200"
            style={{
              top: rect.top,
              height: rect.height,
              left: rect.left + rect.width,
            }}
            onClick={handleFinish}
          />
          {/* Highlight ring around target */}
          <div
            className="fixed pointer-events-none rounded-[14px] ring-2 ring-[#b4a7ff] shadow-[0_0_0_4px_rgba(180,167,255,0.2)] transition-all duration-200"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
          />
        </>
      ) : (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-[3px]"
          onClick={handleFinish}
        />
      )}

      {/* Explanation Popover Card */}
      <div
        style={getPopoverStyle()}
        className="fixed z-10 w-[min(360px,calc(100vw-32px))] rounded-[18px] border border-black/10 dark:border-white/15 bg-white dark:bg-[#18181b] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.28)] space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#b4a7ff]/25 text-[#7c69ef] dark:text-[#b4a7ff]">
              <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
            </span>
            <span className="font-mono-meta text-[11px] text-[#737373] dark:text-[#a1a1aa]">
              Step {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            className="rounded-lg p-1 text-[#737373] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Close tour"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 className="font-editorial text-xl font-medium text-[#141414] dark:text-[#f4f4f2]">
            {step.title}
          </h3>
          <p className="text-sm text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
            {step.description}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={handleFinish}
            className="text-xs font-medium text-[#737373] hover:text-[#141414] dark:text-[#a1a1aa] dark:hover:text-white cursor-pointer"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setStepIndex((i) => i - 1)}
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Back</span>
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                if (isLast) handleFinish();
                else setStepIndex((i) => i + 1);
              }}
            >
              <span>{isLast ? 'Finish' : 'Next'}</span>
              {!isLast && <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
