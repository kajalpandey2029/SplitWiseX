import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CategorySpend, TrendPoint } from '@/types';
import { formatCurrency } from '@/utils/format';

const CHART_COLORS = [
  '#6955F5',
  '#20C997',
  '#9385FF',
  '#F59E0B',
  '#38BDF8',
  '#EC4899',
  '#FB923C',
  '#14B8A6',
];

const tooltipStyle = {
  borderRadius: '12px',
  border: '1px solid #1E2B45',
  backgroundColor: '#111A2D',
  color: '#F5F7FF',
  fontSize: '12px',
};

export function MonthlySpendingChart({
  data,
  currency = 'INR',
}: {
  data: TrendPoint[];
  currency?: string;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-slate-400 dark:text-navy-muted">
        No spending trend data available yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorShared" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6955F5" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#6955F5" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorPersonal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#20C997" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#20C997" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" opacity={0.35} />
          <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#91A0B8' }} />
          <YAxis tick={{ fontSize: 11, fill: '#91A0B8' }} />
          <Tooltip
            formatter={(value: number) => formatCurrency(value, currency)}
            contentStyle={tooltipStyle}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Area
            type="monotone"
            dataKey="shared_spent"
            name="Shared"
            stroke="#6955F5"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#colorShared)"
          />
          <Area
            type="monotone"
            dataKey="personal_spent"
            name="Personal"
            stroke="#20C997"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#colorPersonal)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBreakdownChart({
  data,
  currency = 'INR',
}: {
  data: CategorySpend[];
  currency?: string;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-slate-400 dark:text-navy-muted">
        Add expenses to view category breakdown.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="category"
            cx="50%"
            cy="50%"
            innerRadius={54}
            outerRadius={84}
            paddingAngle={3}
          >
            {data.map((_, idx) => (
              <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => formatCurrency(value, currency)}
            contentStyle={tooltipStyle}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PersonalVsSharedBarChart({
  personal,
  shared,
  currency = 'INR',
}: {
  personal: number;
  shared: number;
  currency?: string;
}) {
  const chartData = [
    { name: 'Personal', amount: personal },
    { name: 'Shared', amount: shared },
  ];
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E2B45" opacity={0.35} />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#91A0B8' }} />
          <YAxis tick={{ fontSize: 11, fill: '#91A0B8' }} />
          <Tooltip
            formatter={(value: number) => formatCurrency(value, currency)}
            contentStyle={tooltipStyle}
          />
          <Bar dataKey="amount" radius={[10, 10, 0, 0]}>
            <Cell fill="#20C997" />
            <Cell fill="#6955F5" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
