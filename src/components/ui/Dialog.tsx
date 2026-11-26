import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
    >
      <div
        className="fixed inset-0 bg-[#1f1b16]/40 dark:bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative z-10 w-full rounded-[16px] border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] bg-[#fdfbf7] dark:bg-[#1c1a18] shadow-[0_12px_32px_rgba(31,27,22,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]',
          maxWidthClass
        )}
      >
        <div className="flex items-start justify-between border-b border-[rgba(31,27,22,0.08)] dark:border-[rgba(239,233,222,0.08)] px-6 py-4">
          <div>
            <h2
              id="dialog-title"
              className="font-editorial text-lg font-medium text-[#1f1b16] dark:text-[#efe9de]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#7b7266] dark:text-[#8a847a]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7b7266] hover:bg-[#efe9df] hover:text-[#1f1b16] dark:text-[#8a847a] dark:hover:bg-[#262421] dark:hover:text-[#efe9de] transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
