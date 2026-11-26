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
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-6 py-16 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#efe9df] dark:bg-[#262421] text-[#7b7266] dark:text-[#8a847a]">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <h3 className="font-editorial text-lg font-medium text-[#1f1b16] dark:text-[#efe9de]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#5e554a] dark:text-[#aaa398] leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
