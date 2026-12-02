import type { ExpenseItem, SplitMethod } from '@/types';

export interface SplitDraft {
  user_id: number;
  name: string;
  selected: boolean;
  share_amount: number;
  share_percentage: number;
  share_units: number;
}

export function computeSplitPreview(
  totalAmount: number,
  method: SplitMethod,
  drafts: SplitDraft[],
  items: ExpenseItem[] = []
): { shares: Record<number, number>; isValid: boolean; error?: string } {
  const totalCents = Math.round(totalAmount * 100);
  if (totalCents <= 0) {
    return { shares: {}, isValid: false, error: 'Total amount must be greater than 0.' };
  }

  const active = drafts.filter((d) => d.selected);
  const shares: Record<number, number> = {};

  if (method === 'itemized') {
    if (items.length === 0) {
      return { shares, isValid: false, error: 'Add at least one bill item.' };
    }
    const userCents: Record<number, number> = {};
    let itemsTotalCents = 0;
    for (const item of items) {
      if (item.assigned_user_ids.length === 0) {
        return { shares, isValid: false, error: `Assign "${item.name || 'Item'}" to at least one person.` };
      }
      const lineCents = Math.round((item.unit_price * item.quantity + item.tax - item.discount) * 100);
      if (lineCents < 0) {
        return { shares, isValid: false, error: `Item "${item.name}" cannot have a negative total.` };
      }
      itemsTotalCents += lineCents;
      const n = item.assigned_user_ids.length;
      const base = Math.floor(lineCents / n);
      const rem = lineCents - base * n;
      item.assigned_user_ids.forEach((uid, idx) => {
        userCents[uid] = (userCents[uid] ?? 0) + base + (idx < rem ? 1 : 0);
      });
    }
    if (Math.abs(itemsTotalCents - totalCents) > 1) {
      return {
        shares,
        isValid: false,
        error: `Items sum (${(itemsTotalCents / 100).toFixed(2)}) must match expense total (${totalAmount.toFixed(2)}).`,
      };
    }
    Object.entries(userCents).forEach(([uid, c]) => {
      shares[Number(uid)] = c / 100;
    });
    return { shares, isValid: true };
  }

  if (active.length === 0) {
    return { shares, isValid: false, error: 'Select at least one participant.' };
  }

  if (method === 'equal') {
    const base = Math.floor(totalCents / active.length);
    const rem = totalCents - base * active.length;
    active.forEach((d, idx) => {
      shares[d.user_id] = (base + (idx < rem ? 1 : 0)) / 100;
    });
    return { shares, isValid: true };
  }

  if (method === 'custom') {
    const sumCents = active.reduce((acc, d) => acc + Math.round((d.share_amount || 0) * 100), 0);
    active.forEach((d) => {
      shares[d.user_id] = Number((d.share_amount || 0).toFixed(2));
    });
    if (sumCents !== totalCents) {
      return {
        shares,
        isValid: false,
        error: `Custom amounts sum (${(sumCents / 100).toFixed(2)}) must equal ${totalAmount.toFixed(2)}.`,
      };
    }
    return { shares, isValid: true };
  }

  if (method === 'percentage') {
    const pctSum = active.reduce((acc, d) => acc + (d.share_percentage || 0), 0);
    const rawCents = active.map((d) => Math.floor((totalCents * (d.share_percentage || 0)) / 100));
    let diff = totalCents - rawCents.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (diff > 0 && active.length > 0) {
      rawCents[idx % active.length] += 1;
      diff -= 1;
      idx += 1;
    }
    active.forEach((d, i) => {
      shares[d.user_id] = rawCents[i] / 100;
    });
    if (Math.abs(pctSum - 100) > 0.05) {
      return {
        shares,
        isValid: false,
        error: `Percentages must total 100% (currently ${pctSum.toFixed(1)}%).`,
      };
    }
    return { shares, isValid: true };
  }

  if (method === 'shares') {
    const totalUnits = active.reduce((acc, d) => acc + (d.share_units || 0), 0);
    if (totalUnits <= 0) {
      return { shares, isValid: false, error: 'Total shares must be greater than 0.' };
    }
    const rawCents = active.map((d) => Math.floor((totalCents * (d.share_units || 0)) / totalUnits));
    let diff = totalCents - rawCents.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (diff > 0 && active.length > 0) {
      rawCents[idx % active.length] += 1;
      diff -= 1;
      idx += 1;
    }
    active.forEach((d, i) => {
      shares[d.user_id] = rawCents[i] / 100;
    });
    return { shares, isValid: true };
  }

  return { shares, isValid: false, error: 'Invalid split method.' };
}
