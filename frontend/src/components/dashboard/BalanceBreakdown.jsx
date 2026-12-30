import { Banknote, CreditCard, Landmark, Lock, ShieldCheck } from 'lucide-react';
import { formatColomboDate, formatCurrency } from '../../utils/formatters.js';

export function BalanceBreakdown({ summary, currency = 'LKR' }) {
  const goalPct =
    summary.goalsTargetTotal > 0
      ? Math.min(100, Math.round((summary.goalsSavedTotal / summary.goalsTargetTotal) * 100))
      : 0;

  const cards = [
    {
      label: 'Bank Accounts',
      value: formatCurrency(summary.bankBalance, currency),
      note: 'Checking & digital wallets',
      icon: Landmark,
      color: 'var(--color-primary)',
      bg: 'var(--color-accent-soft)',
    },
    {
      label: 'Cash Balance',
      value: formatCurrency(summary.cashBalance, currency),
      note: 'Physical wallet cash',
      icon: Banknote,
      color: 'var(--color-income)',
      bg: 'var(--color-income-soft)',
    },
    {
      label: 'Fixed Deposits',
      value: formatCurrency(summary.fdPrincipal, currency),
      note: summary.fdNextPayoutDate
        ? `Excluded from spendable · Next payout ${formatColomboDate(summary.fdNextPayoutDate)}`
        : `${summary.fdCount} active FD${summary.fdCount === 1 ? '' : 's'} · Excluded from spendable`,
      icon: Lock,
      color: 'var(--color-accent)',
      bg: 'var(--color-accent-soft)',
    },
    {
      label: 'Debt & Credit Cards',
      value: formatCurrency(summary.totalDebt, currency),
      note: `Cards: ${formatCurrency(summary.creditCardDebt, currency)} · Loans: ${formatCurrency(summary.loanDebt, currency)}`,
      icon: CreditCard,
      color: 'var(--color-expense)',
      bg: 'var(--color-expense-soft)',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map(({ label, value, note, icon: Icon, color, bg }) => (
        <div key={label} className="surface-card p-4 flex items-start gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: bg, color }}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>
              {label}
            </p>
            <p className="text-base font-bold tabular-nums mt-0.5 truncate" style={{ color: 'var(--color-text)' }}>
              {value}
            </p>
            <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--color-text-muted)' }}>
              {note}
            </p>
          </div>
        </div>
      ))}

      {/* Optional compact Emergency / Goals strip spanning full width when goals exist */}
      {summary.goalsTargetTotal > 0 && (
        <div className="sm:col-span-2 xl:col-span-4 surface-card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--color-income-soft)', color: 'var(--color-income)' }}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: 'var(--color-text)' }}>
                Savings Goals Progress ({summary.goalsCount} Active)
              </p>
              <p className="text-[11px] tabular-nums" style={{ color: 'var(--color-text-muted)' }}>
                {formatCurrency(summary.goalsSavedTotal, currency)} of {formatCurrency(summary.goalsTargetTotal, currency)}
              </p>
            </div>
          </div>
          <div className="flex-1 flex items-center gap-3">
            <div
              className="flex-1 h-2.5 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--color-card-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${goalPct}%`, backgroundColor: 'var(--color-accent)' }}
              />
            </div>
            <span className="text-xs font-bold tabular-nums w-10 text-right" style={{ color: 'var(--color-accent)' }}>
              {goalPct}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
