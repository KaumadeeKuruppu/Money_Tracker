const COLOMBO_OFFSET_MS = 5.5 * 60 * 60 * 1000; // UTC+05:30 (Sri Lanka has no DST)

/**
 * Returns YYYY, MM, DD parts for "now" (or a given Date) in Asia/Colombo timezone.
 */
export function getColomboDateParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [year, month, day] = formatter.format(date).split('-').map(Number);
  return { year, month, day };
}

/**
 * Converts a Colombo wall-clock timestamp (UTC+05:30) into a MySQL UTC DATETIME string.
 */
function colomboLocalToUtcSql(year, month, day, hour = 0, minute = 0, second = 0) {
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second) - COLOMBO_OFFSET_MS;
  return new Date(utcMs).toISOString().slice(0, 19).replace('T', ' ');
}

export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Builds [startUtc, endUtc] inclusive MySQL DATETIME bounds for Day / Month / Year in Asia/Colombo.
 */
export function buildPeriodRange(period = 'month', dateParam) {
  const nowParts = getColomboDateParts();
  let year = nowParts.year;
  let month = nowParts.month;
  let day = nowParts.day;

  if (typeof dateParam === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    const [y, m, d] = dateParam.split('-').map(Number);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= getDaysInMonth(y, m)) {
      year = y;
      month = m;
      day = d;
    }
  } else if (typeof dateParam === 'string' && /^\d{4}-\d{2}$/.test(dateParam)) {
    const [y, m] = dateParam.split('-').map(Number);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12) {
      year = y;
      month = m;
    }
  } else if (typeof dateParam === 'string' && /^\d{4}$/.test(dateParam)) {
    const y = Number(dateParam);
    if (y >= 2000 && y <= 2100) {
      year = y;
    }
  }

  const normalizedPeriod = ['day', 'month', 'year'].includes(period) ? period : 'month';

  if (normalizedPeriod === 'day') {
    return {
      period: 'day',
      label: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      startUtc: colomboLocalToUtcSql(year, month, day, 0, 0, 0),
      endUtc: colomboLocalToUtcSql(year, month, day, 23, 59, 59),
      year,
      month,
      day,
    };
  }

  if (normalizedPeriod === 'year') {
    return {
      period: 'year',
      label: String(year),
      startUtc: colomboLocalToUtcSql(year, 1, 1, 0, 0, 0),
      endUtc: colomboLocalToUtcSql(year, 12, 31, 23, 59, 59),
      year,
      month: 1,
      day: 1,
    };
  }

  const lastDay = getDaysInMonth(year, month);
  return {
    period: 'month',
    label: `${year}-${String(month).padStart(2, '0')}`,
    startUtc: colomboLocalToUtcSql(year, month, 1, 0, 0, 0),
    endUtc: colomboLocalToUtcSql(year, month, lastDay, 23, 59, 59),
    year,
    month,
    day: 1,
  };
}

/**
 * Remaining days in the current Asia/Colombo month (minimum 1 to avoid divide-by-zero).
 */
export function getRemainingDaysInCurrentMonth() {
  const { year, month, day } = getColomboDateParts();
  const totalDays = getDaysInMonth(year, month);
  return Math.max(1, totalDays - day + 1);
}
