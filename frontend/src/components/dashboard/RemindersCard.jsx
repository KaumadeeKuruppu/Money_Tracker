import { useState } from 'react';
import {
  BellRing,
  CalendarClock,
  CreditCard,
  Landmark,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { formatColomboDate, formatCurrency } from '../../utils/formatters.js';

const REMINDER_TABS = [
  { id: 'payable', label: 'To Pay' },
  { id: 'all', label: 'All' },
  { id: 'receivable', label: 'Upcoming Income' },
];

function getCategoryIcon(category) {
  if (category === 'credit_card' || category === 'loan') return CreditCard;
  if (category === 'fd_interest') return Landmark;
  if (category === 'salary') return TrendingUp;
  return Receipt;
}

function getDueBadge(daysUntil) {
  if (daysUntil < 0) {
    return {
      text: `${Math.abs(daysUntil)}d overdue`,
      bg: 'var(--color-expense-soft)',
      color: 'var(--color-expense)',
    };
  }
  if (daysUntil === 0) {
    return {
      text: 'Due Today',
      bg: 'var(--color-expense-soft)',
      color: 'var(--color-expense)',
    };
  }
  if (daysUntil <= 3) {
    return {
      text: `In ${daysUntil}d`,
      bg: 'var(--color-warning-soft)',
      color: 'var(--color-warning)',
    };
  }
  return {
    text: `In ${daysUntil}d`,
    bg: 'var(--color-card-subtle)',
    color: 'var(--color-text-muted)',
  };
}

export function RemindersCard({
  reminders = [],
  summary = { payableTotal: 0, payableCount: 0, receivableTotal: 0, count: 0 },
  period = 'month',
  periodLabel = 'This Month',
  currency = 'LKR',
}) {
  const [filter, setFilter] = useState('payable');

  const visibleItems = reminders.filter((item) => {
    if (filter === 'all') return true;
    return item.kind === filter;
  });

  const periodText =
    period === 'day'
      ? 'today'
      : period === 'year'
      ? `in ${periodLabel}`
      : `for ${periodLabel}`;

  return (
    <div className="surface-card p-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--color-warning-soft)', color: 'var(--color-warning)' }}
          >
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>
              Reminders
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
              Scheduled payments &amp; due dates {periodText}
            </p>
          </div>
        </div>

        {/* Summary pill */}
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border w-fit"
          style={{
            backgroundColor: 'var(--color-card-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          <CalendarClock className="h-4 w-4 shrink-0" style={{ color: 'var(--color-expense)' }} />
          <div className="text-xs">
            <span style={{ color: 'var(--color-text-muted)' }}>Due to Pay: </span>
            <span className="font-bold tabular-nums" style={{ color: 'var(--color-expense)' }}>
              {formatCurrency(summary.payableTotal, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-2">
        {REMINDER_TABS.map((tab) => {
          const active = filter === tab.id;
          const count =
            tab.id === 'all'
              ? reminders.length
              : reminders.filter((r) => r.kind === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--color-primary)' : 'transparent',
                borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
                color: active ? '#FFFFFF' : 'var(--color-text-muted)',
              }}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <div
          className="py-8 text-center rounded-xl border border-dashed text-xs sm:text-sm"
          style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          {filter === 'payable'
            ? `No payments due ${periodText}.`
            : filter === 'receivable'
            ? `No upcoming income scheduled ${periodText}.`
            : `No reminders scheduled ${periodText}.`}
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
          {visibleItems.map((item) => {
            const Icon = getCategoryIcon(item.category);
            const badge = getDueBadge(item.daysUntil);
            const isPayable = item.kind === 'payable';

            return (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isPayable ? 'var(--color-expense-soft)' : 'var(--color-income-soft)',
                      color: isPayable ? 'var(--color-expense)' : 'var(--color-income)',
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text)' }}>
                        {item.title}
                      </p>
                      <span
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: badge.bg, color: badge.color }}
                      >
                        {badge.text}
                      </span>
                    </div>
                    <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-text-muted)' }}>
                      Due {formatColomboDate(`${item.dueDate}T00:00:00+05:30`)}
                      {item.note ? ` · ${item.note}` : ''}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className="text-sm font-bold tabular-nums"
                    style={{ color: isPayable ? 'var(--color-expense)' : 'var(--color-income)' }}
                  >
                    {isPayable ? '' : '+'}
                    {formatCurrency(item.amount, currency)}
                  </p>
                  {item.isEssential && (
                    <span className="text-[10px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
                      Essential
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
