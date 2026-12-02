import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/format';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'emerald';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, disabled, ...props }, ref) => {
    const variants = {
      primary:
        'bg-brand-600 text-white hover:bg-brand-700 active:scale-[0.98] shadow-sm hover:shadow-glow focus-visible:ring-brand-500',
      emerald:
        'bg-emerald-500 text-[#04241B] font-semibold hover:bg-emerald-400 active:scale-[0.98] shadow-sm focus-visible:ring-emerald-500',
      secondary:
        'bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-navy-elevated dark:text-navy-softwhite dark:hover:bg-[#1A2742]',
      outline:
        'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-navy-border dark:bg-navy-elevated dark:text-navy-softwhite dark:hover:bg-[#192640]',
      ghost:
        'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-navy-muted dark:hover:bg-navy-elevated dark:hover:text-navy-softwhite',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.98] shadow-sm focus-visible:ring-rose-500',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
      md: 'h-10 px-4 text-sm rounded-xl gap-2',
      lg: 'h-11 px-5 text-sm rounded-xl gap-2',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 dark:focus-visible:ring-offset-navy-midnight',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
