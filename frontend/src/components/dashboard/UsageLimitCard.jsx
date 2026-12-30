import { useState } from 'react';
import { Check, Pencil, RotateCcw, Wallet, X } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters.js';

const STORAGE_KEY = 'mt_custom_usage_limits';

function loadLimits(userKey) {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${userKey}`);
    return raw ? JSON.parse(raw) : { day: null, month: null, year: null };
  } catch {
    return { day: null, month: null, year: null };
  }
}

export function UsageLimitCard({
  userKey = 'default',
  period = 'month',
  periodLabel = '',
  summary,
  currency = 'LKR',
}) {
  const [customLimits, setCustomLimits] = useState(() => loadLimits(userKey));
  const [editing, setEditing] = useState(false);
  const [draftValue, setDraftValue] = useState('');

  const saveLimits = (next) => {
    setCustomLimits(next);
    try {
      localStorage.setItem(`${STORAGE_KEY}_${userKey}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  };

  // Auto-calculated period usage allowance (changes distinctly between Day / Month / Year!)
  const monthlyAuto =
    summary.monthlyBudget && summary.monthlyBudget > 0
      ? summary.monthlyBudget
      : Math.max(0, summary.spendableBalance - (summary.upcomingEssentialBills || 0));

  const autoAmount =
    period === 'day'
      ? Math.max(0, summary.safeToSpend || monthlyAuto / 30)
      : period === 'year'
      ? monthlyAuto * 12
      : monthlyAuto;

  const hasCustom = customLimits[period] !== null && customLimits[period] > 0;
  const allocatedAmount = hasCustom ? customLimits[period] : autoAmount;

  const spent = summary.totalExpense || 0;
  const remaining = allocatedAmount - spent;
  const usedPct =
    allocatedAmount > 0 ? Math.min(100, Math.round((spent / allocatedAmount) * 100)) : spent > 0 ? 100 : 0;

  const title =
    period === 'day'
      ? `Daily Usage · ${periodLabel}`
      : period === 'year'
      ? `Yearly Usage · ${periodLabel}`
      : `Monthly Usage · ${periodLabel}`;

  const progressColor =
    usedPct >= 90
      ? 'var(--color-expense)'
      : usedPct >= 70
      ? 'var(--color-warning)'
      : 'var(--color-accent)';

  const openEditor = () => {
    setDraftValue(String(Math.round(allocatedAmount)));
    setEditing(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const num = Number(draftValue);
    if (!Number.isFinite(num) || num <= 0) return;
    saveLimits({ ...customLimits, [period]: num });
    setEditing(false);
  };

  const handleReset = () => {
    saveLimits({ ...customLimits, [period]: null });
    setEditing(false);
  };

  return (
    <div className="surface-card p-5 flex flex-col justify-between gap-3 transition-transform duration-150 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            {title}
          </p>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span
              className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: remaining < 0 ? 'var(--color-expense-soft)' : 'var(--color-accent-soft)',
                color: remaining < 0 ? 'var(--color-expense)' : 'var(--color-primary)',
              }}
            >
              {remaining < 0
                ? `OVER ${formatCurrency(Math.abs(remaining), currency)}`
                : `LEFT ${formatCurrency(remaining, currency)}`}
            </span>
            {hasCustom && (
              <span
                className="text-[10px] font-medium px-1.5 py-0.5 rounded-full border"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
              >
                Custom
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!editing && (
            <button
              type="button"
              onClick={openEditor}
              className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors hover:opacity-80"
              style={{
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-muted)',
                backgroundColor: 'var(--color-card-subtle)',
              }}
              title={`Set custom ${period} usage amount`}
              aria-label={`Set custom ${period} usage amount`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--color-accent-soft)', color: 'var(--color-primary)' }}
          >
            <Wallet className="h-4.5 w-4.5" />
          </div>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-2">
          <label className="block text-[11px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
            Set {period === 'day' ? 'Daily' : period === 'year' ? 'Yearly' : 'Monthly'} Usage Limit ({currency})
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min="1"
              step="0.01"
              value={draftValue}
              onChange={(e) => setDraftValue(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-sm font-semibold tabular-nums outline-none"
              style={{
                backgroundColor: 'var(--color-card-subtle)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
              autoFocus
            />
            <button
              type="submit"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-white cursor-pointer shrink-0"
              style={{ backgroundColor: '#16A36A' }}
              title="Save"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0"
              style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
              title="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {hasCustom && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:underline"
              style={{ color: 'var(--color-accent)' }}
            >
              <RotateCcw className="h-3 w-3" /> Reset to auto-calculated
            </button>
          )}
        </form>
      ) : (
        <div>
          <p
            className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums break-words"
            style={{ color: 'var(--color-text)' }}
          >
            {formatCurrency(allocatedAmount, currency)}
          </p>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
            Total spendable: <span className="font-semibold tabular-nums">{formatCurrency(summary.spendableBalance, currency)}</span>
          </p>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span style={{ color: 'var(--color-text-muted)' }}>
                Spent {formatCurrency(spent, currency)}
              </span>
              <span className="font-semibold tabular-nums" style={{ color: progressColor }}>
                {usedPct}% used
              </span>
            </div>
            <div
              className="h-1.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--color-card-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${usedPct}%`, backgroundColor: progressColor }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
