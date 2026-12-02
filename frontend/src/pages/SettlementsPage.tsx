import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Scale, X } from 'lucide-react';
import { groupsApi, settlementsApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDate } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import { SettleUpModal } from '@/components/settlements/SettleUpModal';

export function SettlementsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const { data: settlements = [], isLoading } = useQuery({
    queryKey: ['settlements', statusFilter],
    queryFn: () => settlementsApi.history({ status: statusFilter || undefined }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'completed' | 'cancelled' }) =>
      settlementsApi.update(id, { status }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['settlements'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['group-balances'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast({
        title: vars.status === 'completed' ? 'Settlement confirmed' : 'Settlement cancelled',
        variant: 'success',
      });
    },
    onError: (err: Error) => toast({ title: 'Action failed', description: err.message, variant: 'error' }),
  });

  const activeGroup = groups.find((g) => g.id === selectedGroupId) || groups[0] || null;
  const [settleOpen, setSettleOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Settlements</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track, confirm, or cancel recorded repayments across your groups.
          </p>
        </div>
        {groups.length > 0 && (
          <div className="flex items-center gap-2">
            {groups.length > 1 && (
              <select
                aria-label="Select group for settlement"
                value={activeGroup?.id || ''}
                onChange={(e) => setSelectedGroupId(Number(e.target.value))}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
            <Button size="sm" variant="emerald" onClick={() => setSettleOpen(true)}>
              <Scale className="h-4 w-4" /> Record Settlement
            </Button>
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: '', label: 'All' },
          { value: 'pending', label: 'Pending' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === f.value
                ? 'bg-brand-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : settlements.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-6 w-6" />}
          title="No settlements found"
          description="Record a settlement from any group's balance tab or click Record Settlement above."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Settlement Ledger</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
            {settlements.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {s.payer_name} → {s.receiver_name}
                    </p>
                    <Badge
                      variant={
                        s.status === 'completed'
                          ? 'emerald'
                          : s.status === 'cancelled'
                          ? 'rose'
                          : 'amber'
                      }
                    >
                      {s.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {s.group_name} · {s.payment_method} · {formatDate(s.created_at, user?.date_format)}
                    {s.notes ? ` · "${s.notes}"` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {formatCurrency(s.amount, s.currency)}
                  </span>
                  {s.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="emerald"
                        onClick={() => updateMutation.mutate({ id: s.id, status: 'completed' })}
                      >
                        <Check className="h-3.5 w-3.5" /> Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateMutation.mutate({ id: s.id, status: 'cancelled' })}
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeGroup && (
        <SettleUpModal
          open={settleOpen}
          onClose={() => setSettleOpen(false)}
          group={activeGroup}
        />
      )}
    </div>
  );
}
