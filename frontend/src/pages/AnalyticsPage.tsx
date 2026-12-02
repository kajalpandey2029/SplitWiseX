import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi, groupsApi } from '@/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/utils/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  CategoryBreakdownChart,
  MonthlySpendingChart,
  PersonalVsSharedBarChart,
} from '@/components/charts/SpendingCharts';

export function AnalyticsPage() {
  const { user } = useAuth();
  const [granularity, setGranularity] = useState<'monthly' | 'weekly'>('monthly');
  const [groupId, setGroupId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const { data: overview } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: analyticsApi.overview,
  });

  const { data: trends = [] } = useQuery({
    queryKey: ['analytics', 'trends', granularity, groupId, startDate, endDate],
    queryFn: () =>
      analyticsApi.trends({
        granularity,
        group_id: groupId || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['analytics', 'categories', groupId, startDate, endDate],
    queryFn: () =>
      analyticsApi.categories({
        group_id: groupId || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }),
  });

  const { data: groupSpend = [] } = useQuery({
    queryKey: ['analytics', 'groups'],
    queryFn: analyticsApi.groups,
  });

  const currency = user?.currency || 'INR';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Personal Finance Analytics</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time insights computed from your stored personal and shared transactions.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['monthly', 'weekly'] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGranularity(g)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                granularity === g ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Groups & Personal</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-slate-500">Average Expense</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {overview ? formatCurrency(overview.average_expense, currency) : '—'}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">Total Transactions</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {overview?.total_transactions ?? 0}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">Top Category</p>
          <p className="mt-2 text-2xl font-bold text-brand-600 dark:text-brand-400">
            {overview?.top_category || 'None'}
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{granularity === 'monthly' ? 'Monthly' : 'Weekly'} Spending Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlySpendingChart data={trends} currency={currency} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Category Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryBreakdownChart data={categories} currency={currency} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Personal vs. Shared Spending</CardTitle>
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
            <CardTitle>Group-wise Spending</CardTitle>
          </CardHeader>
          <CardContent>
            {groupSpend.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No group spending data yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {groupSpend.map((g) => (
                  <div key={g.group_id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {g.group_name}
                      </p>
                      <p className="text-xs text-slate-500">{g.transaction_count} transactions</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatCurrency(g.your_share, currency)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        of {formatCurrency(g.total_spent, currency)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
