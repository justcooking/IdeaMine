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
    'bg-[#1f1b16] text-[#fdfbf7] hover:bg-[#332c24] dark:bg-[#efe9de] dark:text-[#161513] dark:hover:bg-[#e2dad0] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
  secondary:
    'bg-[#efe9df] text-[#1f1b16] hover:bg-[#e6dfd2] dark:bg-[#262421] dark:text-[#efe9de] dark:hover:bg-[#302d29] border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)]',
  ghost:
    'text-[#5e554a] hover:text-[#1f1b16] hover:bg-[#efe9df]/70 dark:text-[#aaa398] dark:hover:text-[#efe9de] dark:hover:bg-[#262421]',
  danger:
    'bg-[#dc2626] text-white hover:bg-[#b91c1c] dark:bg-[#e5484d] dark:hover:bg-[#dc2626]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg',
  md: 'h-9 px-4 text-sm rounded-lg',
  lg: 'h-11 px-5 text-sm rounded-[10px]',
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
        'inline-flex items-center justify-center gap-2 font-medium transition-[background-color,color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b45309] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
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
