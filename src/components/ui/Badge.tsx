import React from 'react';
import { cn } from '../../lib/utils';
import type { IdeaStatus } from '../../types/domain';

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
  colorDot?: string | null;
}

export function Badge({ children, className, colorDot }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/70 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300',
        className
      )}
    >
      {colorDot && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: colorDot }}
        />
      )}
      {children}
    </span>
  );
}

const statusStyles: Record<IdeaStatus, string> = {
  New: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300',
  Exploring:
    'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-300',
  Developing:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  'On Hold':
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
  Archived:
    'border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
};

export function StatusBadge({ status }: { status: IdeaStatus }) {
  return <Badge className={statusStyles[status]}>{status}</Badge>;
}
