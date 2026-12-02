import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { computeSplitPreview, type SplitDraft } from '@/utils/splits';
import { formatCurrency } from '@/utils/format';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/AuthPages';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider } from '@/contexts/AuthContext';

describe('Bill-Splitting Engine', () => {
  const drafts: SplitDraft[] = [
    { user_id: 1, name: 'Alice', selected: true, share_amount: 0, share_percentage: 60, share_units: 2 },
    { user_id: 2, name: 'Bob', selected: true, share_amount: 0, share_percentage: 40, share_units: 1 },
    { user_id: 3, name: 'Charlie', selected: true, share_amount: 0, share_percentage: 0, share_units: 1 },
  ];

  it('distributes equal split rounding without drift', () => {
    const res = computeSplitPreview(100, 'equal', drafts);
    expect(res.isValid).toBe(true);
    const sum = Object.values(res.shares).reduce((a, b) => a + b, 0);
    expect(Number(sum.toFixed(2))).toBe(100);
  });

  it('validates custom split sums', () => {
    const invalid = computeSplitPreview(100, 'custom', [
      { ...drafts[0], share_amount: 40 },
      { ...drafts[1], share_amount: 40 },
    ]);
    expect(invalid.isValid).toBe(false);

    const valid = computeSplitPreview(100, 'custom', [
      { ...drafts[0], share_amount: 40 },
      { ...drafts[1], share_amount: 60 },
    ]);
    expect(valid.isValid).toBe(true);
  });

  it('computes percentage and share-based splits accurately', () => {
    const pct = computeSplitPreview(250, 'percentage', drafts.slice(0, 2));
    expect(pct.isValid).toBe(true);
    expect(pct.shares[1]).toBe(150);
    expect(pct.shares[2]).toBe(100);

    const sh = computeSplitPreview(400, 'shares', drafts);
    expect(sh.isValid).toBe(true);
    expect(sh.shares[1]).toBe(200);
    expect(sh.shares[2]).toBe(100);
    expect(sh.shares[3]).toBe(100);
  });

  it('computes itemized splits accurately', () => {
    const res = computeSplitPreview(300, 'itemized', drafts, [
      { name: 'Pizza', unit_price: 200, quantity: 1, tax: 0, discount: 0, assigned_user_ids: [1, 2] },
      { name: 'Juice', unit_price: 100, quantity: 1, tax: 0, discount: 0, assigned_user_ids: [2] },
    ]);
    expect(res.isValid).toBe(true);
    expect(res.shares[1]).toBe(100);
    expect(res.shares[2]).toBe(200);
  });
});

describe('Formatting & Landing Page', () => {
  it('formats INR currency properly', () => {
    expect(formatCurrency(1250.5, 'INR')).toContain('1,250.50');
  });

  it('renders LandingPage headline and CTAs without conflicting button classes', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Shared expenses,/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get Started Free/i })).toBeInTheDocument();
    const signInBtn = screen.getByRole('button', { name: /Sign In/i });
    expect(signInBtn).toBeInTheDocument();
    expect(signInBtn.className).not.toContain('bg-white');
  });

  it('renders LoginPage form with email, password, and submit button', () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <LoginPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    );
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
  });
});
