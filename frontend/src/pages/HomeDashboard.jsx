import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Database,
  Info,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx';
import { StatCard } from '../components/dashboard/StatCard.jsx';
import { UsageLimitCard } from '../components/dashboard/UsageLimitCard.jsx';
import { OtherBalancesPanel } from '../components/dashboard/OtherBalancesPanel.jsx';
import { RemindersCard } from '../components/dashboard/RemindersCard.jsx';
import { IncomeExpenseChart } from '../components/dashboard/IncomeExpenseChart.jsx';
import { ExpenseCategoryChart } from '../components/dashboard/ExpenseCategoryChart.jsx';
import { RecentTransactions } from '../components/dashboard/RecentTransactions.jsx';
import { QuickAddModal } from '../components/dashboard/QuickAddModal.jsx';
import { dashboardApi } from '../api/dashboardApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  INITIAL_SAMPLE_TRANSACTIONS,
  SAMPLE_ACCOUNTS,
  buildSampleDashboardData,
} from '../data/sampleDashboardData.js';
import {
  formatColomboDate,
  formatCurrency,
  getColomboTodayString,
  getGreeting,
} from '../utils/formatters.js';

const PERIODS = [
  { id: 'day', label: 'Day' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
];

function getDefaultDateForPeriod(period) {
  const today = getColomboTodayString(); // YYYY-MM-DD in Asia/Colombo
  if (period === 'day') return today;
  if (period === 'month') return today.slice(0, 7); // YYYY-MM
  return today.slice(0, 4); // YYYY
}

export function HomeDashboard() {
  const { user, isSampleMode, logout } = useAuth();
  const currency = user?.currencyCode || 'LKR';

  const [period, setPeriod] = useState('month');
  const [selectedDate, setSelectedDate] = useState(() => getDefaultDateForPeriod('month'));
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const handlePeriodChange = (nextPeriod) => {
    setPeriod(nextPeriod);
    setSelectedDate(getDefaultDateForPeriod(nextPeriod));
  };

  // Local state strictly for Sample Preview Mode
  const [sampleAccounts, setSampleAccounts] = useState(SAMPLE_ACCOUNTS);
  const [sampleTransactions, setSampleTransactions] = useState(INITIAL_SAMPLE_TRANSACTIONS);

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick Add modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('expense');

  const fetchDashboard = useCallback(async () => {
    setError('');
    if (isSampleMode) {
      const samplePayload = buildSampleDashboardData({
        period,
        date: selectedDate,
        search: searchQuery,
        type: typeFilter,
        accounts: sampleAccounts,
        transactions: sampleTransactions,
      });
      setDashboard(samplePayload);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await dashboardApi.getSummary({
        period,
        date: selectedDate,
        search: searchQuery,
        type: typeFilter,
      });
      setDashboard(res.data);
    } catch (err) {
      setError(err.message || 'Could not load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, [isSampleMode, period, selectedDate, searchQuery, typeFilter, sampleAccounts, sampleTransactions]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboard();
    }, searchQuery ? 200 : 0);
    return () => clearTimeout(timer);
  }, [fetchDashboard, searchQuery]);

  const openQuickAdd = (type) => {
    setModalType(type);
    setModalOpen(true);
  };

  const handleQuickAddSubmit = async (payload) => {
    if (isSampleMode) {
      const sourceAcc = sampleAccounts.find((a) => a.id === payload.accountId);
      const destAcc = sampleAccounts.find((a) => a.id === payload.destinationAccountId);
      const cat = dashboard?.categories?.find((c) => c.id === payload.categoryId);

      // Update sample account balances accurately
      setSampleAccounts((prev) =>
        prev.map((acc) => {
          if (payload.txType === 'income' && acc.id === payload.accountId) {
            return { ...acc, currentBalance: acc.currentBalance + payload.amount };
          }
          if (payload.txType === 'expense' && acc.id === payload.accountId) {
            return { ...acc, currentBalance: acc.currentBalance - payload.amount };
          }
          if (payload.txType === 'transfer') {
            if (acc.id === payload.accountId) {
              return { ...acc, currentBalance: acc.currentBalance - payload.amount };
            }
            if (acc.id === payload.destinationAccountId) {
              return { ...acc, currentBalance: acc.currentBalance + payload.amount };
            }
          }
          return acc;
        })
      );

      // Prepend new sample transaction
      setSampleTransactions((prev) => [
        {
          id: Date.now(),
          uuid: payload.uuid || `sample-${Date.now()}`,
          txType: payload.txType,
          title: payload.title,
          amount: payload.amount,
          transactionDate: new Date().toISOString(),
          categoryName:
            payload.txType === 'transfer' ? 'Internal Transfer' : cat?.name || 'Other',
          categoryColor: payload.txType === 'transfer' ? '#14B8A6' : cat?.color || '#64748B',
          accountName: sourceAcc?.name || 'Account',
          destinationAccountName: destAcc?.name || null,
          isAutoGenerated: false,
          status: 'completed',
          syncStatus: 'pending',
        },
        ...prev,
      ]);
      return;
    }

    await dashboardApi.createTransaction(payload);
    await fetchDashboard();
  };

  const summary = dashboard?.summary;
  const firstName = user?.fullName?.split(' ')[0] || 'there';

  return (
    <DashboardLayout
      pageTitle={`${getGreeting()}, ${firstName}`}
      pageSubtitle={`${formatColomboDate(new Date(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · Asia/Colombo`}
      notifications={dashboard?.notifications || []}
    >
      {/* Data Source Notice Banner */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border w-fit"
          style={{
            backgroundColor: isSampleMode ? 'var(--color-warning-soft)' : 'var(--color-income-soft)',
            borderColor: 'transparent',
            color: isSampleMode ? 'var(--color-warning)' : 'var(--color-income)',
          }}
        >
          {isSampleMode ? <Info className="h-3.5 w-3.5 shrink-0" /> : <Database className="h-3.5 w-3.5 shrink-0" />}
          <span>
            {isSampleMode
              ? 'Sample Preview Data — Not connected to MySQL yet'
              : 'Live Database · Isolated multi-user MySQL data'}
          </span>
          {isSampleMode && (
            <button
              type="button"
              onClick={logout}
              className="underline font-semibold ml-1 cursor-pointer"
            >
              Sign in
            </button>
          )}
        </div>

        {/* Day / Month / Year Filter Switcher + Specific Date Picker */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-1 rounded-xl border w-fit"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
            }}
            role="tablist"
            aria-label="Financial period filter"
          >
            {PERIODS.map(({ id, label }) => {
              const active = period === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handlePeriodChange(id)}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--color-primary)' : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--color-text-muted)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {period === 'day' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
              aria-label="Select date"
            />
          )}

          {period === 'month' && (
            <input
              type="month"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
              aria-label="Select month"
            />
          )}

          {period === 'year' && (
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
              aria-label="Select year"
            >
              {[2024, 2025, 2026, 2027, 2028].map((yr) => (
                <option key={yr} value={String(yr)}>
                  {yr}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Quick Add Action Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="lg:hidden">
          <h1 className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {dashboard?.periodLabel || 'Current Period'} · Asia/Colombo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => openQuickAdd('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-sm cursor-pointer hover:opacity-95 transition-opacity"
            style={{ backgroundColor: '#16A36A' }}
          >
            <Plus className="h-4 w-4" />
            Add Income
          </button>
          <button
            type="button"
            onClick={() => openQuickAdd('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white shadow-sm cursor-pointer hover:opacity-95 transition-opacity"
            style={{ backgroundColor: '#DC5252' }}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </button>
          <button
            type="button"
            onClick={() => openQuickAdd('transfer')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer hover:opacity-90 transition-opacity"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-accent)',
              color: 'var(--color-accent)',
            }}
          >
            <ArrowLeftRight className="h-4 w-4" />
            Transfer
          </button>
        </div>
      </div>

      {error && (
        <div
          className="mb-5 p-4 rounded-xl text-sm border"
          style={{
            backgroundColor: 'var(--color-expense-soft)',
            color: 'var(--color-expense)',
            borderColor: 'var(--color-expense)',
          }}
        >
          {error}
        </div>
      )}

      {loading && !dashboard ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="surface-card h-32 animate-pulse" />
          ))}
        </div>
      ) : summary ? (
        <div className="space-y-5">
          {/* Primary KPI Row: Dynamic Usage Limit/Amount (Daily/Monthly/Yearly), Total Income & Total Expenses */}
          <section
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
            aria-label="Key financial metrics"
          >
            <UsageLimitCard
              userKey={user?.uuid || user?.id || 'default'}
              period={dashboard.period}
              periodLabel={dashboard.periodLabel}
              summary={summary}
              currency={currency}
            />
            <StatCard
              title={`Total Income · ${dashboard.periodLabel}`}
              value={formatCurrency(summary.totalIncome, currency)}
              subtitle={`${summary.incomeCount ?? 0} income transaction${(summary.incomeCount ?? 0) === 1 ? '' : 's'} · Transfers excluded`}
              icon={TrendingUp}
              tone="income"
            />
            <StatCard
              title={`Total Expenses · ${dashboard.periodLabel}`}
              value={formatCurrency(summary.totalExpense, currency)}
              subtitle={
                summary.periodRemainingBudget !== null && summary.periodRemainingBudget !== undefined
                  ? `${summary.expenseCount ?? 0} expense${(summary.expenseCount ?? 0) === 1 ? '' : 's'} · Left of budget: ${formatCurrency(summary.periodRemainingBudget, currency)}`
                  : `${summary.expenseCount ?? 0} expense transaction${(summary.expenseCount ?? 0) === 1 ? '' : 's'} · Actual spending only`
              }
              icon={TrendingDown}
              tone="expense"
            />
          </section>

          {/* Other Balances (Hidden by default — user expands only when needed) */}
          <section aria-label="Other account balances and net worth">
            <OtherBalancesPanel summary={summary} currency={currency} />
          </section>

          {/* Period-Filtered Reminders (Payments due for selected Day / Month / Year) */}
          <section aria-label="Upcoming payment reminders">
            <RemindersCard
              reminders={dashboard.reminders || []}
              summary={dashboard.remindersSummary}
              period={dashboard.period}
              periodLabel={dashboard.periodLabel}
              currency={currency}
            />
          </section>

          {/* Charts Row (Income vs Expense + Expense Categories) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <IncomeExpenseChart
                data={dashboard.incomeExpenseTrend}
                periodLabel={dashboard.periodLabel}
                currency={currency}
              />
            </div>
            <div className="lg:col-span-5">
              <ExpenseCategoryChart
                data={dashboard.expenseByCategory}
                currency={currency}
              />
            </div>
          </section>

          {/* Recent Transactions with Search & Type Filter */}
          <section>
            <RecentTransactions
              transactions={dashboard.recentTransactions}
              currency={currency}
              periodLabel={dashboard.periodLabel}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
            />
          </section>
        </div>
      ) : null}

      <QuickAddModal
        isOpen={modalOpen}
        initialType={modalType}
        accounts={dashboard?.accounts || []}
        categories={dashboard?.categories || []}
        onClose={() => setModalOpen(false)}
        onSubmit={handleQuickAddSubmit}
      />
    </DashboardLayout>
  );
}
