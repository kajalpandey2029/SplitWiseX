import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Edit3,
  Plus,
  Scale,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { expensesApi, groupsApi, settlementsApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDate } from '@/utils/format';
import type { SuggestedTransfer } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { CategoryIcon, GROUP_CATEGORIES } from '@/components/ui/CategoryIcon';
import { ConfirmDialog, Skeleton } from '@/components/ui/Feedback';
import { ExpenseModal } from '@/components/expenses/ExpenseModal';
import { SettleUpModal } from '@/components/settlements/SettleUpModal';

export function GroupDetailPage() {
  const { groupId } = useParams();
  const id = Number(groupId);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'expenses' | 'balances' | 'members' | 'settlements'>('expenses');
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<SuggestedTransfer | null>(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberEmail, setMemberEmail] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Trip');
  const [editDesc, setEditDesc] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: group, isLoading } = useQuery({
    queryKey: ['groups', id],
    queryFn: () => groupsApi.get(id),
    enabled: Boolean(id),
  });

  const { data: allGroups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const { data: balances } = useQuery({
    queryKey: ['group-balances', id],
    queryFn: () => groupsApi.balances(id),
    enabled: Boolean(id),
  });

  const { data: expensesData } = useQuery({
    queryKey: ['expenses', 'group', id],
    queryFn: () => expensesApi.list({ group_id: id, page_size: 50 }),
    enabled: Boolean(id),
  });

  const { data: settlements = [] } = useQuery({
    queryKey: ['settlements', 'group', id],
    queryFn: () => settlementsApi.history({ group_id: id }),
    enabled: Boolean(id),
  });

  const addMemberMutation = useMutation({
    mutationFn: () => groupsApi.addMember(id, memberEmail),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups', id] });
      queryClient.invalidateQueries({ queryKey: ['group-balances', id] });
      toast({ title: 'Member added', variant: 'success' });
      setMemberEmail('');
      setAddMemberOpen(false);
    },
    onError: (err: Error) => {
      toast({ title: 'Could not add member', description: err.message, variant: 'error' });
    },
  });

  const updateGroupMutation = useMutation({
    mutationFn: () =>
      groupsApi.update(id, { name: editName, category: editCategory, description: editDesc }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['groups', id] });
      toast({ title: 'Group updated', variant: 'success' });
      setEditOpen(false);
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'error' }),
  });

  const deleteGroupMutation = useMutation({
    mutationFn: () => groupsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast({ title: 'Group deleted', variant: 'success' });
      navigate('/groups');
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'error' }),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (uid: number) => groupsApi.removeMember(id, uid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups', id] });
      queryClient.invalidateQueries({ queryKey: ['group-balances', id] });
      toast({ title: 'Member removed', variant: 'info' });
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'error' }),
  });

  if (isLoading || !group) {
    return <Skeleton className="h-64 w-full" />;
  }

  const copyInvite = () => {
    navigator.clipboard.writeText(group.invite_code);
    toast({ title: 'Invite code copied', description: group.invite_code, variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/groups')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{group.name}</h2>
              <Badge variant="brand">{group.category}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {group.description || 'Shared expense group'} · Invite Code:{' '}
              <button
                onClick={copyInvite}
                className="inline-flex items-center gap-1 font-mono font-semibold text-brand-600 hover:underline"
              >
                {group.invite_code} <Copy className="h-3 w-3" />
              </button>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setExpenseOpen(true)}>
            <Plus className="h-4 w-4" /> Add Expense
          </Button>
          <Button
            size="sm"
            variant="emerald"
            onClick={() => {
              setSelectedTransfer(null);
              setSettleOpen(true);
            }}
          >
            <Scale className="h-4 w-4" /> Settle Up
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditName(group.name);
              setEditCategory(group.category);
              setEditDesc(group.description || '');
              setEditOpen(true);
            }}
          >
            <Edit3 className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4 text-rose-500" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {(['expenses', 'balances', 'members', 'settlements'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-colors ${
              tab === t
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'expenses' && (
        <Card>
          <CardHeader>
            <CardTitle>Group Expenses ({expensesData?.total ?? 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {!expensesData || expensesData.items.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No expenses recorded in this group yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {expensesData.items.map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between py-3.5 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon category={exp.category} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {exp.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          Paid by {exp.payer_name} · {formatDate(exp.expense_date, user?.date_format)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatCurrency(exp.amount, exp.currency)}
                      </p>
                      <Badge variant="slate">{exp.split_method}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'balances' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Member Balances</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {balances?.balances.map((b) => (
                <div
                  key={b.user_id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 dark:border-slate-800"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{b.name}</p>
                    <p className="text-xs text-slate-500">
                      Paid {formatCurrency(b.total_paid, user?.currency)} · Share{' '}
                      {formatCurrency(b.total_share, user?.currency)}
                    </p>
                  </div>
                  <span
                    className={
                      Number(b.net_balance) >= 0
                        ? 'text-sm font-bold text-emerald-600'
                        : 'text-sm font-bold text-rose-600'
                    }
                  >
                    {Number(b.net_balance) >= 0 ? '+' : ''}
                    {formatCurrency(b.net_balance, user?.currency)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Simplified Debt Suggestions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {balances?.is_settled ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    All settled up!
                  </p>
                  <p className="text-xs text-slate-500">Every member has a zero net balance.</p>
                </div>
              ) : (
                balances?.suggested_settlements.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {s.from_user_name} → {s.to_user_name}
                      </p>
                      <p className="text-xs font-bold text-emerald-600">
                        {formatCurrency(s.amount, user?.currency)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="emerald"
                      onClick={() => {
                        setSelectedTransfer(s);
                        setSettleOpen(true);
                      }}
                    >
                      Record Payment
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'members' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Members ({group.members.length})</CardTitle>
            <Button size="sm" onClick={() => setAddMemberOpen(true)}>
              <UserPlus className="h-4 w-4" /> Add Member
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
            {group.members.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {m.name} {m.user_id === user?.id && '(You)'}
                  </p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={m.role === 'admin' ? 'brand' : 'slate'}>{m.role}</Badge>
                  {m.user_id !== group.created_by && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removeMemberMutation.mutate(m.user_id)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'settlements' && (
        <Card>
          <CardHeader>
            <CardTitle>Settlement History</CardTitle>
          </CardHeader>
          <CardContent>
            {settlements.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No settlements recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {settlements.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {s.payer_name} → {s.receiver_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.payment_method} · {formatDate(s.created_at, user?.date_format)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatCurrency(s.amount, s.currency)}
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
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ExpenseModal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        groups={allGroups}
        defaultGroupId={group.id}
      />

      <SettleUpModal
        open={settleOpen}
        onClose={() => setSettleOpen(false)}
        group={group}
        defaultPayerId={selectedTransfer?.from_user_id}
        defaultReceiverId={selectedTransfer?.to_user_id}
        defaultAmount={selectedTransfer ? Number(selectedTransfer.amount) : undefined}
      />

      <Modal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title="Add Member by Email"
        description="The user must have a SplitWiseX account, or share the invite code."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMemberMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Member Email"
            type="email"
            placeholder="friend@example.com"
            value={memberEmail}
            onChange={(e) => setMemberEmail(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAddMemberOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={addMemberMutation.isPending}>
              Add Member
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Group">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateGroupMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Group Name" value={editName} onChange={(e) => setEditName(e.target.value)} required />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Category
            </label>
            <select
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {GROUP_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Description"
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateGroupMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteGroupMutation.mutate()}
        title="Delete Group?"
        description="This permanently deletes the group, its expenses, and settlement records."
        isLoading={deleteGroupMutation.isPending}
      />
    </div>
  );
}
