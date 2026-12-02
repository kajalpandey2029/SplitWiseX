import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { expensesApi, groupsApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDate } from '@/utils/format';
import type { Expense } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { CategoryIcon, EXPENSE_CATEGORIES } from '@/components/ui/CategoryIcon';
import { ConfirmDialog, EmptyState, Skeleton } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { ExpenseModal } from '@/components/expenses/ExpenseModal';

export function ExpensesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [groupId, setGroupId] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [detailExpense, setDetailExpense] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingExpense(null);
      setModalOpen(true);
      setSearchParams({});
    }
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
      setPage(1);
    }
  }, [searchParams, setSearchParams]);

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', { search, groupId, category, sortBy, page }],
    queryFn: () =>
      expensesApi.list({
        search: search || undefined,
        group_id: groupId || undefined,
        category: category || undefined,
        sort_by: sortBy,
        page,
        page_size: 15,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => expensesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast({ title: 'Expense deleted', variant: 'success' });
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'error' }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Expenses</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search, filter, and manage all personal and shared expenses.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingExpense(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Expense
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              placeholder="Search title or notes..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <select
            value={groupId}
            onChange={(e) => {
              setGroupId(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Groups & Personal</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>
        </div>
      </Card>

      {/* Expense List */}
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No matching expenses"
          description="Try adjusting your filters or create a new expense."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingExpense(null);
                setModalOpen(true);
              }}
            >
              Add Expense
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.items.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <CategoryIcon category={exp.category} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailExpense(exp)}
                        className="truncate text-left text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                      >
                        {exp.title}
                      </button>
                      <Badge variant="slate">{exp.category}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {exp.group_name || 'Personal'} · Paid by {exp.payer_name} ·{' '}
                      {formatDate(exp.expense_date, user?.date_format)} · {exp.participants.length}{' '}
                      participant(s)
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {formatCurrency(exp.amount, exp.currency)}
                    </p>
                    <p className="text-[11px] uppercase tracking-wide text-slate-400">
                      {exp.split_method}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      aria-label="Edit expense"
                      onClick={() => {
                        setEditingExpense(exp);
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      aria-label="Delete expense"
                      onClick={() => setDeleteTarget(exp)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {data.total > data.page_size && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
              <span>
                Page {data.page} of {Math.ceil(data.total / data.page_size)}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page * data.page_size >= data.total}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(detailExpense)}
        onClose={() => setDetailExpense(null)}
        title={detailExpense?.title || 'Expense Details'}
        description={
          detailExpense
            ? `${detailExpense.group_name || 'Personal'} · ${formatDate(detailExpense.expense_date, user?.date_format)}`
            : undefined
        }
      >
        {detailExpense && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
              <div>
                <p className="text-xs text-slate-500">Paid by {detailExpense.payer_name}</p>
                <p className="text-xs capitalize text-slate-400">
                  Split: {detailExpense.split_method}
                </p>
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatCurrency(detailExpense.amount, detailExpense.currency)}
              </p>
            </div>

            {detailExpense.notes && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold">Notes:</span> {detailExpense.notes}
              </p>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Participant Shares
              </p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {detailExpense.participants.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {p.user_name}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(p.share_amount, detailExpense.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ExpenseModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        groups={groups}
        expenseToEdit={editingExpense}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Expense?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? Group balances will be recalculated automatically.`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
