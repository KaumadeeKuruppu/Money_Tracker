import { useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, PiggyBank, Scale } from 'lucide-react';
import { StatCard } from './StatCard.jsx';
import { BalanceBreakdown } from './BalanceBreakdown.jsx';
import { formatCurrency } from '../../utils/formatters.js';

const STORAGE_KEY = 'mt_show_other_balances';

export function OtherBalancesPanel({ summary, currency = 'LKR' }) {
  // Hidden by default so Home Dashboard stays focused on Daily Spendable, Income, and Expense
  const [expanded, setExpanded] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={toggleExpanded}
        className="w-full surface-card px-5 py-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors hover:opacity-95 text-left"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--color-accent-soft)',
              color: 'var(--color-accent)',
            }}
          >
            {expanded ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
              {expanded ? 'Hide Other Balances' : 'Show Other Balances'}
            </p>
            <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
              Savings · Net Worth · Bank Accounts · Cash · Fixed Deposits · Debt &amp; Goals
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className="hidden sm:inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full"
            style={{
              backgroundColor: 'var(--color-card-subtle)',
              color: 'var(--color-text-muted)',
            }}
          >
            {expanded ? 'Collapse' : 'Expand'}
          </span>
          {expanded ? (
            <ChevronUp className="h-4.5 w-4.5" style={{ color: 'var(--color-text-muted)' }} />
          ) : (
            <ChevronDown className="h-4.5 w-4.5" style={{ color: 'var(--color-text-muted)' }} />
          )}
        </div>
      </button>

      {expanded && (
        <div className="space-y-4">
          {/* Savings & Net Worth cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard
              title="Savings Summary"
              value={formatCurrency(summary.savingsBalance, currency)}
              subtitle="Locked savings accounts (excluded from daily spendable)"
              icon={PiggyBank}
              tone="accent"
            />
            <StatCard
              title="Net Worth"
              value={formatCurrency(summary.netWorth, currency)}
              badge="Assets − Liabilities"
              subtitle={`Assets ${formatCurrency(summary.totalAssets, currency)} · Debt ${formatCurrency(summary.totalDebt, currency)}`}
              icon={Scale}
              tone="warning"
            />
          </div>

          {/* Bank / Cash / FD / Debt & Savings Goals breakdown */}
          <BalanceBreakdown summary={summary} currency={currency} />
        </div>
      )}
    </div>
  );
}
