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
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-black/8 dark:border-white/9 bg-[#f6f6f5] dark:bg-[#161618] px-6 py-16 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#e4e4e2] dark:bg-[#222226] text-[#525252] dark:text-[#a1a1aa]">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <h3 className="font-editorial text-lg font-medium text-[#141414] dark:text-[#f4f4f2]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#525252] dark:text-[#a1a1aa] leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
