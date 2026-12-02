import {
  Utensils,
  ShoppingCart,
  Plane,
  Car,
  Hotel,
  ShoppingBag,
  Film,
  Zap,
  Home,
  HeartPulse,
  GraduationCap,
  Receipt,
} from 'lucide-react';
import { cn } from '@/utils/format';

export const EXPENSE_CATEGORIES = [
  'Food',
  'Groceries',
  'Travel',
  'Transport',
  'Accommodation',
  'Shopping',
  'Entertainment',
  'Utilities',
  'Rent',
  'Healthcare',
  'Education',
  'Other',
] as const;

export const GROUP_CATEGORIES = [
  'Trip',
  'Roommates',
  'Hostel',
  'Family',
  'Friends',
  'Event',
  'Other',
] as const;

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const map: Record<string, { icon: typeof Utensils; color: string }> = {
    Food: { icon: Utensils, color: 'bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400' },
    Groceries: { icon: ShoppingCart, color: 'bg-lime-50 text-lime-600 dark:bg-lime-950/50 dark:text-lime-400' },
    Travel: { icon: Plane, color: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400' },
    Transport: { icon: Car, color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400' },
    Accommodation: { icon: Hotel, color: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400' },
    Shopping: { icon: ShoppingBag, color: 'bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400' },
    Entertainment: { icon: Film, color: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/50 dark:text-fuchsia-400' },
    Utilities: { icon: Zap, color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400' },
    Rent: { icon: Home, color: 'bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400' },
    Healthcare: { icon: HeartPulse, color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400' },
    Education: { icon: GraduationCap, color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400' },
    Other: { icon: Receipt, color: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' },
  };
  const cfg = map[category] || map.Other;
  const Icon = cfg.icon;
  return (
    <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', cfg.color, className)}>
      <Icon className="h-4 w-4" />
    </div>
  );
}
