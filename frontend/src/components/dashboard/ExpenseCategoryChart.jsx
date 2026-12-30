import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';
import { formatCurrency } from '../../utils/formatters.js';

export function ExpenseCategoryChart({ data = [], currency = 'LKR' }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="surface-card p-5 flex flex-col h-full">
      <div className="mb-4">
        <h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>
          Expense Categories
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
          Breakdown of actual spending
        </p>
      </div>

      {total <= 0 || data.length === 0 ? (
        <div
          className="flex-1 min-h-[260px] flex items-center justify-center rounded-xl border border-dashed text-sm text-center px-4"
          style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          Add an expense to see your category breakdown.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4 flex-1">
          <div className="relative h-[220px] w-[220px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={2.5}
                  strokeWidth={0}
                >
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color || '#64748B'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                    borderColor: isDark ? '#374151' : '#E2E8F0',
                    borderRadius: '0.75rem',
                    color: isDark ? '#F9FAFB' : '#172B4D',
                    fontSize: '12px',
                  }}
                  formatter={(value) => formatCurrency(value, currency)}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
              <span className="text-[11px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
                Total Spent
              </span>
              <span className="text-sm font-bold tabular-nums mt-0.5" style={{ color: 'var(--color-text)' }}>
                {formatCurrency(total, currency)}
              </span>
            </div>
          </div>

          <div className="w-full space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
            {data.map((item) => {
              const pct = ((item.value / total) * 100).toFixed(1);
              return (
                <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color || '#64748B' }}
                    />
                    <span className="font-medium truncate" style={{ color: 'var(--color-text)' }}>
                      {item.name}
                    </span>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <span className="font-semibold" style={{ color: 'var(--color-text)' }}>
                      {pct}%
                    </span>
                    <span className="block text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                      {formatCurrency(item.value, currency)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
