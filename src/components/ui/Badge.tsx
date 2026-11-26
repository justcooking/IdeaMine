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
        'inline-flex items-center gap-1.5 rounded-md border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.1)] bg-[#efe9df]/60 dark:bg-[#262421] px-2 py-0.5 text-xs font-normal text-[#5e554a] dark:text-[#aaa398]',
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
  New: 'border-[#b45309]/25 bg-[#b45309]/8 text-[#92400e] dark:border-[#d97706]/30 dark:bg-[#d97706]/15 dark:text-[#f59e0b]',
  Exploring:
    'border-[rgba(31,27,22,0.12)] bg-[#efe9df] text-[#1f1b16] dark:border-[rgba(239,233,222,0.14)] dark:bg-[#262421] dark:text-[#efe9de]',
  Developing:
    'border-[#16a34a]/25 bg-[#16a34a]/8 text-[#15803d] dark:border-[#4cc38a]/25 dark:bg-[#4cc38a]/12 dark:text-[#4cc38a]',
  'On Hold':
    'border-[#d97706]/25 bg-[#d97706]/10 text-[#92400e] dark:border-[#f59e0b]/25 dark:bg-[#f59e0b]/12 dark:text-[#fbbf24]',
  Archived:
    'border-[rgba(31,27,22,0.08)] bg-transparent text-[#7b7266] dark:border-[rgba(239,233,222,0.08)] dark:text-[#8a847a]',
};

export function StatusBadge({ status }: { status: IdeaStatus }) {
  return <Badge className={statusStyles[status]}>{status}</Badge>;
}
