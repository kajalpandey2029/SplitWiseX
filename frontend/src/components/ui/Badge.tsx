import React from 'react';
import { cn } from '@/utils/format';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'brand' | 'emerald' | 'amber' | 'rose' | 'slate';
  className?: string;
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  const styles = {
    default: 'bg-slate-100 text-slate-700 dark:bg-navy-elevated dark:text-navy-muted',
    brand: 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-400',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-navy-elevated dark:text-navy-muted',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
