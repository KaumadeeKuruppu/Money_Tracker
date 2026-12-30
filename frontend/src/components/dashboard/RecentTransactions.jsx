import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Search,
} from 'lucide-react';
import { formatColomboDateTime, formatCurrency } from '../../utils/formatters.js';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'income', label: 'Income' },
  { id: 'expense', label: 'Expense' },
  { id: 'transfer', label: 'Transfer' },
  { id: 'debt_settlement', label: 'Debt Payment' },
];

export function RecentTransactions({
  transactions = [],
  currency = 'LKR',
  periodLabel,
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
}) {
  const renderIcon = (txType) => {
    if (txType === 'income') {
      return {
        icon: ArrowDownLeft,
        bg: 'var(--color-income-soft)',
        color: 'var(--color-income)',
        prefix: '+',
      };
    }
    if (txType === 'expense') {
      return {
        icon: ArrowUpRight,
        bg: 'var(--color-expense-soft)',
        color: 'var(--color-expense)',
        prefix: '-',
      };
    }
    if (txType === 'debt_settlement') {
      return {
        icon: CreditCard,
        bg: 'var(--color-warning-soft)',
        color: 'var(--color-warning)',
        prefix: '',
      };
    }
    return {
      icon: ArrowLeftRight,
      bg: 'var(--color-accent-soft)',
      color: 'var(--color-accent)',
      prefix: '',
    };
  };

  return (
    <div className="surface-card p-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>
            Recent Transactions
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            {periodLabel ? `${transactions.length} record${transactions.length === 1 ? '' : 's'} for ${periodLabel} · ` : ''}
            Asia/Colombo time
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search
            className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--color-text-muted)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, category, account..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm outline-none transition-colors focus:ring-2"
            style={{
              backgroundColor: 'var(--color-card-subtle)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          />
        </div>
      </div>

      {/* Type filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-2">
        {FILTER_OPTIONS.map((opt) => {
          const active = typeFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onTypeFilterChange(opt.id)}
              className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--color-primary)' : 'transparent',
                borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
                color: active ? '#FFFFFF' : 'var(--color-text-muted)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {transactions.length === 0 ? (
        <div
          className="py-12 text-center rounded-xl border border-dashed text-sm"
          style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          No transactions match your current filter.
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
          {transactions.map((tx) => {
            const meta = renderIcon(tx.txType);
            const Icon = meta.icon;
            const isNeutral = tx.txType === 'transfer' || tx.txType === 'debt_settlement';

            return (
              <div
                key={tx.uuid || tx.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: meta.bg, color: meta.color }}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text)' }}>
                        {tx.title}
                      </p>
                      {tx.status === 'auto_added' && (
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                          style={{
                            backgroundColor: 'var(--color-accent-soft)',
                            color: 'var(--color-accent)',
                          }}
                        >
                          Auto-added
                        </span>
                      )}
                      {isNeutral && (
                        <span
                          className="text-[10px] font-medium px-1.5 py-0.5 rounded-md border"
                          style={{
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          Not Income/Expense
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-text-muted)' }}>
                      {tx.categoryName} ·{' '}
                      {tx.txType === 'transfer' && tx.destinationAccountName
                        ? `${tx.accountName} → ${tx.destinationAccountName}`
                        : tx.accountName}{' '}
                      · {formatColomboDateTime(tx.transactionDate)}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className="text-sm font-bold tabular-nums"
                    style={{
                      color:
                        tx.txType === 'income'
                          ? 'var(--color-income)'
                          : tx.txType === 'expense'
                          ? 'var(--color-expense)'
                          : 'var(--color-text)',
                    }}
                  >
                    {meta.prefix}
                    {formatCurrency(tx.amount, currency)}
                  </p>
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-medium mt-0.5"
                    style={{
                      color: tx.syncStatus === 'pending' ? 'var(--color-warning)' : 'var(--color-text-muted)',
                    }}
                  >
                    {tx.syncStatus === 'pending' ? (
                      <>
                        <Clock className="h-3 w-3" /> Pending sync
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Synced
                      </>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
