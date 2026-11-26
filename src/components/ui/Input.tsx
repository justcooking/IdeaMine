import React from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, id, className, ...props }, ref) => {
    const inputId = id ?? props.name;
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-[#5e554a] dark:text-[#aaa398]"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'h-10 w-full rounded-lg border border-[rgba(31,27,22,0.12)] dark:border-[rgba(239,233,222,0.12)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-3 text-sm text-[#1f1b16] dark:text-[#efe9de] placeholder:text-[#7b7266] dark:placeholder:text-[#8a847a] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none focus:ring-2 focus:ring-[#b45309]/15 transition-[border-color,box-shadow] duration-150',
            error && 'border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]/15',
            className
          )}
          {...props}
        />
        {error && <span className="text-xs text-[#dc2626] dark:text-[#e5484d]">{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
