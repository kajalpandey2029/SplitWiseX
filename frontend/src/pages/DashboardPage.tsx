import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Receipt,
  Scale,
  ScanLine,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { analyticsApi, expensesApi, groupsApi, settlementsApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, formatDate } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';
import {
  CategoryBreakdownChart,
  MonthlySpendingChart,
  PersonalVsSharedBarChart,
} from '@/components/charts/SpendingCharts';
import { ExpenseModal } from '@/components/expenses/ExpenseModal';
import { CreateGroupModal } from '@/components/groups/CreateGroupModal';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);

  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: analyticsApi.overview,
  });

  const { data: trends = [] } = useQuery({
    queryKey: ['analytics', 'trends', 'monthly'],
    queryFn: () => analyticsApi.trends({ granularity: 'monthly' }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['analytics', 'categories'],
    queryFn: () => analyticsApi.categories(),
  });

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const { data: recentExpenses } = useQuery({
    queryKey: ['expenses', 'recent'],
    queryFn: () => expensesApi.list({ page: 1, page_size: 6 }),
  });

  const { data: pendingSettlements = [] } = useQuery({
    queryKey: ['settlements', 'pending'],
    queryFn: () => settlementsApi.history({ status: 'pending' }),
  });

  const currency = user?.currency || overview?.currency || 'INR';

  const totalGroupSpending = useMemo(
    () => groups.reduce((acc, g) => acc + (Number(g.total_expenses) || 0), 0),
    [groups]
  );

  const kpis = [
    {
      label: 'Total Group Spending',
      value: formatCurrency(totalGroupSpending, currency),
      sub: `${groups.length} active group(s)`,
      icon: Users,
      accent: 'from-brand-600/15 to-transparent border-brand-600/20',
      iconCls: 'bg-brand-600/15 text-brand-600 dark:text-brand-400',
    },
    {
      label: 'Total You Paid',
      value: overview ? formatCurrency(overview.total_paid_by_user, currency) : '—',
      sub: `${overview?.total_transactions ?? 0} total transactions`,
      icon: Wallet,
      accent: 'from-slate-500/10 to-transparent',
      iconCls: 'bg-slate-100 text-slate-700 dark:bg-navy-elevated dark:text-navy-softwhite',
    },
    {
      label: 'Owed to You',
      value: overview ? formatCurrency(overview.total_owed_to_user, currency) : '—',
      sub: 'Receivable balance',
      icon: ArrowDownLeft,
      accent: 'from-emerald-500/15 to-transparent border-emerald-500/25',
      iconCls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'You Owe',
      value: overview ? formatCurrency(overview.total_user_owes, currency) : '—',
      sub: `${pendingSettlements.length} pending settlement(s)`,
      icon: ArrowUpRight,
      accent: 'from-rose-500/15 to-transparent border-rose-500/20',
      iconCls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#080D1B] dark:text-navy-softwhite">
            Good to see you, {user?.name?.split(' ')[0]}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-navy-muted">
            Net position:{' '}
            <span
              className={
                (overview?.net_balance ?? 0) >= 0
                  ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                  : 'font-semibold text-rose-600 dark:text-rose-400'
              }
            >
              {overview ? formatCurrency(overview.net_balance, currency) : '—'}
            </span>{' '}
            · This month:{' '}
            <span className="font-semibold text-[#080D1B] dark:text-navy-softwhite">
              {overview ? formatCurrency(overview.total_expenses_this_month, currency) : '—'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setExpenseModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Expense
          </Button>
          <Button size="sm" variant="outline" onClick={() => setGroupModalOpen(true)}>
            <Users className="h-4 w-4" /> Create Group
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/scanner')}>
            <ScanLine className="h-4 w-4" /> Scan Receipt
          </Button>
          <Button size="sm" variant="emerald" onClick={() => navigate('/settlements')}>
            <Scale className="h-4 w-4" /> Settle Up
          </Button>
        </div>
      </div>

      {/* A. Financial Overview (4 KPI Cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loadingOverview
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)
          : kpis.map((k) => {
              const Icon = k.icon;
              return (
                <Card
                  key={k.label}
                  className={`p-5 bg-gradient-to-br ${k.accent} transition-transform duration-150 hover:-translate-y-0.5`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500 dark:text-navy-muted">
                      {k.label}
                    </span>
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${k.iconCls}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#080D1B] dark:text-navy-softwhite">
                    {k.value}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-navy-muted">{k.sub}</p>
                </Card>
              );
            })}
      </div>

      {/* B. Financial Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Monthly Spending Trend</CardTitle>
              <p className="text-xs text-slate-500 dark:text-navy-muted">
                Shared vs. personal spending over time
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Analytics <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <MonthlySpendingChart data={trends} currency={currency} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <p className="text-xs text-slate-500 dark:text-navy-muted">
              Distribution of your expense shares
            </p>
          </CardHeader>
          <CardContent>
            <CategoryBreakdownChart data={categories} currency={currency} />
          </CardContent>
        </Card>
      </div>

      {/* Personal vs Shared + Financial Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Personal vs. Shared</CardTitle>
          </CardHeader>
          <CardContent>
            <PersonalVsSharedBarChart
              personal={Number(overview?.personal_spending ?? 0)}
              shared={Number(overview?.shared_spending ?? 0)}
              currency={currency}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-600 dark:text-brand-400" /> Financial Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-navy-border dark:bg-navy-elevated">
              <p className="text-xs text-slate-500 dark:text-navy-muted">Highest Spending Category</p>
              <p className="mt-1.5 text-lg font-bold text-[#080D1B] dark:text-navy-softwhite">
                {overview?.top_category || 'None'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-navy-border dark:bg-navy-elevated">
              <p className="text-xs text-slate-500 dark:text-navy-muted">Average Expense</p>
              <p className="mt-1.5 text-lg font-bold text-[#080D1B] dark:text-navy-softwhite">
                {overview ? formatCurrency(overview.average_expense, currency) : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-navy-border dark:bg-navy-elevated">
              <p className="text-xs text-slate-500 dark:text-navy-muted">This Month&apos;s Share</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-lg font-bold text-brand-600 dark:text-brand-400">
                <TrendingUp className="h-4 w-4" />
                {overview ? formatCurrency(overview.total_expenses_this_month, currency) : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-navy-border dark:bg-navy-elevated">
              <p className="text-xs text-slate-500 dark:text-navy-muted">Pending Settlements</p>
              <p className="mt-1.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {pendingSettlements.length} open
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* C. Recent Transactions & D. Active Groups */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Link
              to="/expenses"
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {!recentExpenses || recentExpenses.items.length === 0 ? (
              <EmptyState
                icon={<Receipt className="h-5 w-5" />}
                title="No expenses yet"
                description="Add your first personal or group expense to populate your command center."
                action={
                  <Button size="sm" onClick={() => setExpenseModalOpen(true)}>
                    Add Expense
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-navy-border">
                {recentExpenses.items.map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between py-3 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon category={exp.category} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#080D1B] dark:text-navy-softwhite">
                          {exp.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-navy-muted">
                          {exp.group_name || 'Personal'} · Paid by {exp.payer_name} ·{' '}
                          {formatDate(exp.expense_date, user?.date_format)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#080D1B] dark:text-navy-softwhite">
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

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Active Groups</CardTitle>
            <Link
              to="/groups"
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Manage
            </Link>
          </CardHeader>
          <CardContent>
            {groups.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="No active groups"
                description="Create a group for trips, roommates, or events."
                action={
                  <Button size="sm" onClick={() => setGroupModalOpen(true)}>
                    Create Group
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {groups.slice(0, 4).map((g) => (
                  <Link
                    key={g.id}
                    to={`/groups/${g.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 transition-all hover:border-brand-300 hover:bg-slate-50 dark:border-navy-border dark:bg-navy-elevated/60 dark:hover:border-brand-600/50 dark:hover:bg-navy-elevated"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600/15 text-xs font-bold text-brand-600 dark:text-brand-400">
                        {g.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#080D1B] dark:text-navy-softwhite">
                          {g.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-navy-muted">
                          {g.category} · {g.member_count} members
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={
                          g.your_balance >= 0
                            ? 'text-xs font-bold text-emerald-600 dark:text-emerald-400'
                            : 'text-xs font-bold text-rose-600 dark:text-rose-400'
                        }
                      >
                        {g.your_balance >= 0 ? '+' : ''}
                        {formatCurrency(g.your_balance, currency)}
                      </span>
                      <p className="text-[10px] text-slate-400 dark:text-navy-muted">
                        of {formatCurrency(g.total_expenses, currency)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ExpenseModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        groups={groups}
      />
      <CreateGroupModal open={groupModalOpen} onClose={() => setGroupModalOpen(false)} />
    </div>
  );
}
