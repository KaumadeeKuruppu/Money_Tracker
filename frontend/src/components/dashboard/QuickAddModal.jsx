import { useEffect, useState } from 'react';
import { ArrowLeftRight, TrendingDown, TrendingUp, X } from 'lucide-react';

const TX_TABS = [
  { id: 'income', label: 'Income', icon: TrendingUp },
  { id: 'expense', label: 'Expense', icon: TrendingDown },
  { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
];

export function QuickAddModal({
  isOpen,
  initialType = 'expense',
  accounts = [],
  categories = [],
  onClose,
  onSubmit,
}) {
  const [txType, setTxType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [destinationAccountId, setDestinationAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === txType);

  useEffect(() => {
    if (isOpen) {
      setTxType(initialType);
      setTitle('');
      setAmount('');
      setNotes('');
      setError('');
      setAccountId(accounts[0]?.id ? String(accounts[0].id) : '');
      setDestinationAccountId(accounts[1]?.id ? String(accounts[1].id) : '');
    }
  }, [isOpen, initialType, accounts]);

  useEffect(() => {
    if (txType === 'income' || txType === 'expense') {
      const firstMatch = categories.find((c) => c.type === txType);
      setCategoryId(firstMatch ? String(firstMatch.id) : '');
    } else {
      setCategoryId('');
    }
  }, [txType, categories, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    if (!title.trim() || title.trim().length < 2) {
      setError('Please enter a short description (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!accountId) {
      setError('Please select an account.');
      return;
    }
    if (txType === 'transfer') {
      if (!destinationAccountId) {
        setError('Please select a destination account.');
        return;
      }
      if (accountId === destinationAccountId) {
        setError('Source and destination accounts must be different.');
        return;
      }
    } else if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        uuid: crypto.randomUUID ? crypto.randomUUID() : undefined,
        txType,
        title: title.trim(),
        amount: parsedAmount,
        accountId: Number(accountId),
        destinationAccountId: txType === 'transfer' ? Number(destinationAccountId) : null,
        categoryId: txType === 'transfer' ? null : Number(categoryId),
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save this transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md surface-card p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>
              Quick Add Transaction
            </h2>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {txType === 'transfer'
                ? 'Transfers move money between accounts and are excluded from Income/Expense.'
                : 'Record an accurate financial entry.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer hover:opacity-80"
            style={{ backgroundColor: 'var(--color-card-subtle)', color: 'var(--color-text-muted)' }}
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Transaction Type Switcher */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl border mb-4"
          style={{ backgroundColor: 'var(--color-card-subtle)', borderColor: 'var(--color-border)' }}
        >
          {TX_TABS.map(({ id, label, icon: Icon }) => {
            const active = txType === id;
            const activeColor =
              id === 'income'
                ? 'var(--color-income)'
                : id === 'expense'
                ? 'var(--color-expense)'
                : 'var(--color-accent)';
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTxType(id)}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--color-card)' : 'transparent',
                  color: active ? activeColor : 'var(--color-text-muted)',
                  boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {error && (
          <div
            className="mb-4 p-3 rounded-xl text-xs font-medium border"
            style={{
              backgroundColor: 'var(--color-expense-soft)',
              color: 'var(--color-expense)',
              borderColor: 'var(--color-expense)',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text)' }}>
              Title / Description
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                txType === 'income'
                  ? 'e.g. Monthly Salary'
                  : txType === 'expense'
                  ? 'e.g. Supermarket Groceries'
                  : 'e.g. Bank to Cash'
              }
              className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
              style={{
                backgroundColor: 'var(--color-card-subtle)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text)' }}>
              Amount (LKR)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2.5 rounded-xl border text-sm font-semibold tabular-nums outline-none focus:ring-2"
              style={{
                backgroundColor: 'var(--color-card-subtle)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                {txType === 'transfer' ? 'From Account' : 'Account'}
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                style={{
                  backgroundColor: 'var(--color-card-subtle)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {txType === 'transfer' ? (
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                  To Account
                </label>
                <select
                  value={destinationAccountId}
                  onChange={(e) => setDestinationAccountId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--color-card-subtle)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={filteredCategories.length === 0}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--color-card-subtle)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  {filteredCategories.length === 0 ? (
                    <option value="">No categories — run seed_categories.sql</option>
                  ) : (
                    filteredCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text)' }}>
              Notes (optional)
            </label>
            <textarea
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional reference or note..."
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none resize-none"
              style={{
                backgroundColor: 'var(--color-card-subtle)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium border cursor-pointer"
              style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer transition-opacity disabled:opacity-60"
              style={{
                backgroundColor:
                  txType === 'income'
                    ? '#16A36A'
                    : txType === 'expense'
                    ? '#DC5252'
                    : '#14B8A6',
              }}
            >
              {submitting ? 'Saving...' : `Save ${txType === 'transfer' ? 'Transfer' : txType}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
