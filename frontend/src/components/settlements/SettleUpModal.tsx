import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { settlementsApi } from '@/api/endpoints';
import { useToast } from '@/contexts/ToastContext';
import type { Group, PaymentMethod } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface SettleUpModalProps {
  open: boolean;
  onClose: () => void;
  group: Group;
  defaultPayerId?: number;
  defaultReceiverId?: number;
  defaultAmount?: number;
}

export function SettleUpModal({
  open,
  onClose,
  group,
  defaultPayerId,
  defaultReceiverId,
  defaultAmount,
}: SettleUpModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [payerId, setPayerId] = useState<number>(defaultPayerId || group.members[0]?.user_id || 0);
  const [receiverId, setReceiverId] = useState<number>(
    defaultReceiverId || group.members[1]?.user_id || group.members[0]?.user_id || 0
  );
  const [amount, setAmount] = useState(defaultAmount ? String(defaultAmount) : '');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      if (defaultPayerId) setPayerId(defaultPayerId);
      if (defaultReceiverId) setReceiverId(defaultReceiverId);
      if (defaultAmount) setAmount(String(defaultAmount));
    }
  }, [open, defaultPayerId, defaultReceiverId, defaultAmount]);

  const mutation = useMutation({
    mutationFn: () =>
      settlementsApi.create({
        group_id: group.id,
        payer_id: payerId,
        receiver_id: receiverId,
        amount: parseFloat(amount),
        payment_method: method,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlements'] });
      queryClient.invalidateQueries({ queryKey: ['group-balances', group.id] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast({
        title: 'Settlement recorded',
        description: 'Confirm it once the transfer is received.',
        variant: 'success',
      });
      onClose();
    },
    onError: (err: Error) => {
      toast({ title: 'Could not record settlement', description: err.message, variant: 'error' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (payerId === receiverId) {
      toast({ title: 'Payer and receiver must be different', variant: 'warning' });
      return;
    }
    if (!amount || parseFloat(amount) <= 0) return;
    mutation.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Settlement"
      description="Logs a payment record between members (does not transfer real bank funds)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Who Paid</label>
            <select
              value={payerId}
              onChange={(e) => setPayerId(Number(e.target.value))}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {group.members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Paid To</label>
            <select
              value={receiverId}
              onChange={(e) => setReceiverId(Number(e.target.value))}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {group.members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Amount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Payment Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <Input
          label="Notes (optional)"
          placeholder="e.g. GPay transaction ref"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="emerald" isLoading={mutation.isPending}>
            Record Settlement
          </Button>
        </div>
      </form>
    </Modal>
  );
}
