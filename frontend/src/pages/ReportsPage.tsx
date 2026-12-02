import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { groupsApi, reportsApi } from '@/api/endpoints';
import { useToast } from '@/contexts/ToastContext';
import { EXPENSE_CATEGORIES } from '@/components/ui/CategoryIcon';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

export function ReportsPage() {
  const { toast } = useToast();
  const [groupId, setGroupId] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.list,
  });

  const handleDownload = async (type: 'csv' | 'pdf' | 'settlements') => {
    setDownloading(type);
    try {
      if (type === 'settlements') {
        await reportsApi.downloadSettlements(groupId ? Number(groupId) : undefined);
      } else {
        await reportsApi.downloadExpenses(type, {
          group_id: groupId || undefined,
          category: category || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
        });
      }
      toast({ title: 'Report downloaded', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Try again.',
        variant: 'error',
      });
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reports & Exports</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Generate filtered CSV spreadsheets and formatted PDF expense summaries.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Report Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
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
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              Expense CSV Export
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Spreadsheet-ready export with dates, categories, payers, and split methods.
            </p>
          </div>
          <Button
            className="mt-5 w-full"
            variant="outline"
            isLoading={downloading === 'csv'}
            onClick={() => handleDownload('csv')}
          >
            <FileDown className="h-4 w-4" /> Download CSV
          </Button>
        </Card>

        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              Expense PDF Report
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Clean, formatted PDF report with summary totals and transaction table.
            </p>
          </div>
          <Button
            className="mt-5 w-full"
            isLoading={downloading === 'pdf'}
            onClick={() => handleDownload('pdf')}
          >
            <FileDown className="h-4 w-4" /> Download PDF
          </Button>
        </Card>

        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              Settlements CSV
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Complete audit trail of pending, completed, and cancelled settlements.
            </p>
          </div>
          <Button
            className="mt-5 w-full"
            variant="outline"
            isLoading={downloading === 'settlements'}
            onClick={() => handleDownload('settlements')}
          >
            <FileDown className="h-4 w-4" /> Download Settlements
          </Button>
        </Card>
      </div>
    </div>
  );
}
