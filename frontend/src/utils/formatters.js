export function formatCurrency(amount, currency = 'LKR', showSign = false) {
  const numeric = Number(amount) || 0;
  const formatted = new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(numeric));

  const prefix = numeric < 0 ? '-' : showSign && numeric > 0 ? '+' : '';
  return `${prefix}${currency} ${formatted}`;
}

export function formatCompactCurrency(amount, currency = 'LKR') {
  const numeric = Number(amount) || 0;
  const abs = Math.abs(numeric);
  const sign = numeric < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${currency} ${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}${currency} ${(abs / 1_000).toFixed(1)}K`;
  return `${sign}${currency} ${abs.toFixed(0)}`;
}

export function formatColomboDate(dateValue, options = {}) {
  if (!dateValue) return '—';
  const date = typeof dateValue === 'string' && !dateValue.includes('T')
    ? new Date(`${dateValue.replace(' ', 'T')}Z`)
    : new Date(dateValue);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  }).format(date);
}

export function formatColomboDateTime(dateValue) {
  return formatColomboDate(dateValue, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getColomboTodayString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Colombo',
      hour: 'numeric',
      hour12: false,
    }).format(new Date())
  );

  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getUserInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}
