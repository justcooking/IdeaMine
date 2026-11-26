import React from 'react';
import { cn } from '../../lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#141414] text-white hover:bg-[#27272a] dark:bg-[#f4f4f2] dark:text-[#141414] dark:hover:bg-[#e4e4e7] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
  secondary:
    'bg-white text-[#141414] hover:bg-[#f6f6f5] dark:bg-[#1e1e22] dark:text-[#f4f4f2] dark:hover:bg-[#27272c] border border-black/10 dark:border-white/10',
  ghost:
    'text-[#525252] hover:text-[#141414] hover:bg-black/5 dark:text-[#a1a1aa] dark:hover:text-[#f4f4f2] dark:hover:bg-white/6',
  danger:
    'bg-[#dc2626] text-white hover:bg-[#b91c1c] dark:bg-[#e5484d] dark:hover:bg-[#dc2626]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-full',
  md: 'h-9 px-4 text-sm rounded-full',
  lg: 'h-11 px-5 text-sm rounded-full',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-[background-color,color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c69ef] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
