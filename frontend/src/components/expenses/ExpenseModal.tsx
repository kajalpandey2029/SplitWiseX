import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { expensesApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { Expense, ExpenseCategory, ExpenseItem, Group, SplitMethod } from '@/types';
import { computeSplitPreview, type SplitDraft } from '@/utils/splits';
import { formatCurrency } from '@/utils/format';
import { EXPENSE_CATEGORIES } from '@/components/ui/CategoryIcon';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface ExpenseModalProps {
  open: boolean;
  onClose: () => void;
  groups: Group[];
  defaultGroupId?: number | null;
  expenseToEdit?: Expense | null;
  initialPrefill?: {
    title?: string;
    amount?: number;
    expense_date?: string;
    category?: ExpenseCategory;
    receipt_id?: number;
    items?: ExpenseItem[];
  };
}

export function ExpenseModal({
  open,
  onClose,
  groups,
  defaultGroupId = null,
  expenseToEdit = null,
  initialPrefill,
}: ExpenseModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [groupId, setGroupId] = useState<number | ''>('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paidBy, setPaidBy] = useState<number>(user?.id || 0);
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');
  const [notes, setNotes] = useState('');
  const [drafts, setDrafts] = useState<SplitDraft[]>([]);
  const [items, setItems] = useState<ExpenseItem[]>([]);
  const [receiptId, setReceiptId] = useState<number | undefined>(undefined);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === Number(groupId)) || null,
    [groups, groupId]
  );

  useEffect(() => {
    if (!open) return;
    if (expenseToEdit) {
      setGroupId(expenseToEdit.group_id ?? '');
      setTitle(expenseToEdit.title);
      setAmount(String(expenseToEdit.amount));
      setCategory(expenseToEdit.category);
      setExpenseDate(expenseToEdit.expense_date);
      setPaidBy(expenseToEdit.paid_by);
      setSplitMethod(expenseToEdit.split_method);
      setNotes(expenseToEdit.notes || '');
      setReceiptId(expenseToEdit.receipt_id ?? undefined);
      setItems(expenseToEdit.items || []);
    } else {
      setGroupId(defaultGroupId ?? '');
      setTitle(initialPrefill?.title || '');
      setAmount(initialPrefill?.amount ? String(initialPrefill.amount) : '');
      setCategory(initialPrefill?.category || 'Food');
      setExpenseDate(initialPrefill?.expense_date || new Date().toISOString().slice(0, 10));
      setPaidBy(user?.id || 0);
      setSplitMethod(initialPrefill?.items && initialPrefill.items.length > 0 ? 'itemized' : 'equal');
      setNotes('');
      setReceiptId(initialPrefill?.receipt_id);
      setItems(initialPrefill?.items || []);
    }
  }, [open, expenseToEdit, defaultGroupId, initialPrefill, user]);

  useEffect(() => {
    if (!open) return;
    if (selectedGroup) {
      const memberDrafts: SplitDraft[] = selectedGroup.members.map((m) => {
        const existing = expenseToEdit?.participants.find((p) => p.user_id === m.user_id);
        return {
          user_id: m.user_id,
          name: m.name,
          selected: expenseToEdit ? Boolean(existing) : true,
          share_amount: existing ? Number(existing.share_amount) : 0,
          share_percentage: existing?.share_percentage ? Number(existing.share_percentage) : Number((100 / selectedGroup.members.length).toFixed(2)),
          share_units: existing?.share_units ? Number(existing.share_units) : 1,
        };
      });
      setDrafts(memberDrafts);
      if (!selectedGroup.members.some((m) => m.user_id === paidBy)) {
        setPaidBy(selectedGroup.members[0]?.user_id || user?.id || 0);
      }
    } else if (user) {
      setDrafts([
        {
          user_id: user.id,
          name: user.name,
          selected: true,
          share_amount: Number(amount) || 0,
          share_percentage: 100,
          share_units: 1,
        },
      ]);
      setPaidBy(user.id);
    }
  }, [selectedGroup, open, user, expenseToEdit]);

  const numericAmount = parseFloat(amount) || 0;
  const preview = useMemo(
    () => computeSplitPreview(numericAmount, splitMethod, drafts, items),
    [numericAmount, splitMethod, drafts, items]
  );

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      expenseToEdit ? expensesApi.update(expenseToEdit.id, payload) : expensesApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['group-balances'] });
      toast({
        title: expenseToEdit ? 'Expense updated' : 'Expense added',
        description: `"${title}" has been saved.`,
        variant: 'success',
      });
      onClose();
    },
    onError: (err: Error) => {
      toast({ title: 'Could not save expense', description: err.message, variant: 'error' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({ title: 'Title is required', variant: 'warning' });
      return;
    }
    if (!preview.isValid) {
      toast({ title: 'Invalid split', description: preview.error, variant: 'warning' });
      return;
    }

    const activeDrafts = drafts.filter((d) => d.selected);
    const payload = {
      group_id: groupId === '' ? null : Number(groupId),
      title: title.trim(),
      category,
      amount: numericAmount,
      currency: user?.currency || 'INR',
      paid_by: paidBy,
      split_method: splitMethod,
      expense_date: expenseDate,
      notes: notes.trim() || null,
      receipt_id: receiptId || null,
      participants:
        splitMethod === 'itemized'
          ? []
          : activeDrafts.map((d) => ({
              user_id: d.user_id,
              share_amount: splitMethod === 'custom' ? d.share_amount : undefined,
              share_percentage: splitMethod === 'percentage' ? d.share_percentage : undefined,
              share_units: splitMethod === 'shares' ? d.share_units : undefined,
            })),
      items: splitMethod === 'itemized' ? items : [],
    };
    mutation.mutate(payload);
  };

  const addItem = () => {
    const defaultAssignees = drafts.filter((d) => d.selected).map((d) => d.user_id);
    setItems((prev) => [
      ...prev,
      {
        name: '',
        unit_price: 0,
        quantity: 1,
        tax: 0,
        discount: 0,
        assigned_user_ids: defaultAssignees.length > 0 ? defaultAssignees : user ? [user.id] : [],
      },
    ]);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={expenseToEdit ? 'Edit Expense' : 'Add Expense'}
      description="Record a personal or shared group expense with precise splitting."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Title"
            placeholder="e.g. Dinner at Spice Route"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            label={`Amount (${user?.currency || 'INR'})`}
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Group</label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value ? Number(e.target.value) : '')}
              disabled={Boolean(expenseToEdit)}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Personal (No group)</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Date"
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            required
          />
        </div>

        {selectedGroup && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Paid by</label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(Number(e.target.value))}
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {selectedGroup.members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name} {m.user_id === user?.id ? '(You)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Split method</label>
              <select
                value={splitMethod}
                onChange={(e) => setSplitMethod(e.target.value as SplitMethod)}
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="equal">Equal Split</option>
                <option value="custom">Custom Amounts</option>
                <option value="percentage">Percentage (%)</option>
                <option value="shares">Share-Based</option>
                <option value="itemized">Item-Based</option>
              </select>
            </div>
          </div>
        )}

        {selectedGroup && splitMethod !== 'itemized' && (
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Participants & Shares
            </p>
            {drafts.map((d, idx) => (
              <div key={d.user_id} className="flex items-center justify-between gap-3 text-sm">
                <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={d.selected}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, selected: e.target.checked } : item
                        )
                      )
                    }
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {d.name}
                  </span>
                </label>

                {d.selected && splitMethod === 'custom' && (
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={d.share_amount}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, share_amount: parseFloat(e.target.value) || 0 } : item
                        )
                      )
                    }
                    className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                )}

                {d.selected && splitMethod === 'percentage' && (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={d.share_percentage}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, share_percentage: parseFloat(e.target.value) || 0 } : item
                          )
                        )
                      }
                      className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <span className="text-xs text-slate-400">%</span>
                  </div>
                )}

                {d.selected && splitMethod === 'shares' && (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="1"
                      min="1"
                      value={d.share_units}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, share_units: parseFloat(e.target.value) || 0 } : item
                          )
                        )
                      }
                      className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <span className="text-xs text-slate-400">shares</span>
                  </div>
                )}

                <span className="w-24 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {d.selected ? formatCurrency(preview.shares[d.user_id] ?? 0, user?.currency) : '—'}
                </span>
              </div>
            ))}
          </div>
        )}

        {selectedGroup && splitMethod === 'itemized' && (
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Bill Items</p>
              <Button type="button" size="sm" variant="outline" onClick={addItem}>
                <Plus className="h-3.5 w-3.5" /> Add Item
              </Button>
            </div>
            {items.map((item, idx) => (
              <div key={idx} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50 space-y-2">
                <div className="grid grid-cols-12 gap-2">
                  <input
                    placeholder="Item name"
                    value={item.name}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                      )
                    }
                    className="col-span-5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Price"
                    value={item.unit_price}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, unit_price: parseFloat(e.target.value) || 0 } : it
                        )
                      )
                    }
                    className="col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    step="1"
                    min="1"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, quantity: parseFloat(e.target.value) || 1 } : it
                        )
                      )
                    }
                    className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-2 flex items-center justify-center text-rose-500 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedGroup.members.map((m) => {
                    const assigned = item.assigned_user_ids.includes(m.user_id);
                    return (
                      <button
                        type="button"
                        key={m.user_id}
                        onClick={() =>
                          setItems((prev) =>
                            prev.map((it, i) => {
                              if (i !== idx) return it;
                              const nextIds = assigned
                                ? it.assigned_user_ids.filter((id) => id !== m.user_id)
                                : [...it.assigned_user_ids, m.user_id];
                              return { ...it, assigned_user_ids: nextIds };
                            })
                          )
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          assigned
                            ? 'bg-brand-600 text-white'
                            : 'bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-700'
                        }`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {!preview.isValid && numericAmount > 0 && (
          <p className="text-xs font-medium text-rose-500">{preview.error}</p>
        )}

        <Input
          label="Notes (optional)"
          placeholder="Add any context or bill reference..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            {expenseToEdit ? 'Save Changes' : 'Create Expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
