import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-hairline bg-card px-6 py-16 text-center shadow-[0_2px_10px_rgba(22,21,38,0.03)] dark:shadow-none">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <h3 className="font-editorial text-lg font-medium text-ink">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-ink-secondary leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
