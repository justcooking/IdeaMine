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
        'inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-raised/75 px-2.5 py-0.5 text-xs font-normal text-ink',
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
  New: 'border-accent/20 bg-accent-soft text-accent font-medium',
  Exploring: 'border-transparent bg-accent-soft text-accent font-medium',
  Developing:
    'border-[#16a34a]/20 bg-[#16a34a]/10 text-[#15803d] dark:border-[#4cc38a]/25 dark:bg-[#4cc38a]/12 dark:text-[#4cc38a]',
  'On Hold': 'border-hairline bg-raised text-ink-secondary',
  Archived: 'border-hairline bg-transparent text-ink-muted',
};

export function StatusBadge({ status }: { status: IdeaStatus }) {
  return <Badge className={statusStyles[status]}>{status}</Badge>;
}
