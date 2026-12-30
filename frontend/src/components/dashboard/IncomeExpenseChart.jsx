import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters.js';

export function IncomeExpenseChart({ data = [], periodLabel, currency = 'LKR' }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const incomeColor = isDark ? '#6EE7B7' : '#16A36A';
  const expenseColor = isDark ? '#FCA5A5' : '#DC5252';
  const gridColor = isDark ? '#374151' : '#E2E8F0';
  const axisColor = isDark ? '#9CA3AF' : '#64748B';
  const tooltipBg = isDark ? '#1F2937' : '#FFFFFF';
  const tooltipBorder = isDark ? '#374151' : '#E2E8F0';
  const tooltipText = isDark ? '#F9FAFB' : '#172B4D';

  const hasData = data.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div className="surface-card p-5 flex flex-col h-full">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>
            Income vs Expense
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            {periodLabel} · Internal transfers excluded
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium shrink-0">
          <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: incomeColor }} />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: expenseColor }} />
            Expense
          </span>
        </div>
      </div>

      {!hasData ? (
        <div
          className="flex-1 min-h-[260px] flex items-center justify-center rounded-xl border border-dashed text-sm"
          style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          No income or expense records for this period yet.
        </div>
      ) : (
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }} barGap={6}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisColor, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompactCurrency(v, '').trim()}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)' }}
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: '0.75rem',
                  color: tooltipText,
                  fontSize: '12px',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                }}
                formatter={(value, name) => [
                  formatCurrency(value, currency),
                  name === 'income' ? 'Income' : 'Expense',
                ]}
              />
              <Bar dataKey="income" name="income" fill={incomeColor} radius={[6, 6, 0, 0]} maxBarSize={36} />
              <Bar dataKey="expense" name="expense" fill={expenseColor} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
