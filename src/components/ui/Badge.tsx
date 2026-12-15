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
        'inline-flex items-center gap-1.5 rounded-md border border-hairline bg-raised/70 px-2 py-0.5 text-xs font-normal text-ink-secondary',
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
  New: 'border-accent/25 bg-accent/10 text-accent',
  Exploring: 'border-strong bg-raised text-ink',
  Developing:
    'border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d] dark:border-[#4cc38a]/25 dark:bg-[#4cc38a]/12 dark:text-[#4cc38a]',
  'On Hold':
    'border-[#d97706]/25 bg-[#d97706]/10 text-[#92400e] dark:border-[#f59e0b]/25 dark:bg-[#f59e0b]/12 dark:text-[#fbbf24]',
  Archived: 'border-hairline bg-transparent text-ink-muted',
};

export function StatusBadge({ status }: { status: IdeaStatus }) {
  return <Badge className={statusStyles[status]}>{status}</Badge>;
}
