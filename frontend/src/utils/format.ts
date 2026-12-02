import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function formatCurrency(amount: number | string, currency = 'INR'): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (Number.isNaN(num)) return `${CURRENCY_SYMBOLS[currency] ?? currency}0.00`;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${CURRENCY_SYMBOLS[currency] ?? currency} ${num.toFixed(2)}`;
  }
}

export function formatDate(dateStr: string, formatPref = 'DD MMM YYYY'): string {
  if (!dateStr) return '';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  if (formatPref === 'YYYY-MM-DD') {
    return d.toISOString().slice(0, 10);
  }
  if (formatPref === 'MM/DD/YYYY') {
    return d.toLocaleDateString('en-US');
  }
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}
