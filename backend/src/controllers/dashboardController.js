import crypto from 'node:crypto';
import { pool } from '../config/db.js';
import { buildPeriodRange, getColomboDateParts, getDaysInMonth, getRemainingDaysInCurrentMonth } from '../utils/dateRange.js';
import { parseOrThrow, quickTransactionSchema } from '../utils/validators.js';

const toNum = (val) => Number.parseFloat(val ?? 0) || 0;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toIsoDate(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function diffDaysFromToday(isoDate, todayParts) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const targetMs = Date.UTC(y, m - 1, d);
  const todayMs = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day);
  return Math.round((targetMs - todayMs) / 86400000);
}

/**
 * Clamp scheduled day-of-month to actual last day of month (PDF Section 2.3: e.g. 31st -> Feb 28/29).
 */
function resolveDayInMonth(year, month, desiredDay) {
  const lastDay = getDaysInMonth(year, month);
  return Math.min(Math.max(1, Number(desiredDay) || 1), lastDay);
}

export async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user.id;
    const period = req.query.period || 'month';
    const dateParam = req.query.date;
    const search = (req.query.search || '').trim();
    const txTypeFilter = req.query.type || 'all';

    const range = buildPeriodRange(period, dateParam);
    const currentColombo = getColomboDateParts();

    // 1. Fetch all active accounts belonging to this user
    const [accounts] = await pool.execute(
      `SELECT id, uuid, name, provider_name, account_type, label, last_four_digits,
              current_balance, is_spendable, status, updated_at
       FROM accounts
       WHERE user_id = ? AND status = 'active'
       ORDER BY FIELD(account_type, 'bank', 'cash', 'digital_wallet', 'savings', 'other'), id ASC`,
      [userId]
    );

    let spendableBalance = 0;
    let bankBalance = 0;
    let cashBalance = 0;
    let savingsBalance = 0;
    let totalAccountAssets = 0;

    for (const acc of accounts) {
      const bal = toNum(acc.current_balance);
      totalAccountAssets += bal;
      if (acc.is_spendable) spendableBalance += bal;
      if (acc.account_type === 'bank' || acc.account_type === 'digital_wallet') bankBalance += bal;
      if (acc.account_type === 'cash') cashBalance += bal;
      if (acc.account_type === 'savings') savingsBalance += bal;
    }

    // 2. Fixed Deposits Summary (principal excluded from spendable balance!)
    const [fdRows] = await pool.execute(
      `SELECT COUNT(*) AS fd_count,
              COALESCE(SUM(principal_amount), 0) AS total_principal,
              MIN(next_payout_date) AS next_payout_date
       FROM fixed_deposits
       WHERE user_id = ? AND status = 'active'`,
      [userId]
    );
    const fdPrincipal = toNum(fdRows[0]?.total_principal);
    const fdCount = Number(fdRows[0]?.fd_count || 0);

    // 3. Debts & Credit Card Summary
    const [debtRows] = await pool.execute(
      `SELECT COUNT(*) AS debt_count,
              COALESCE(SUM(outstanding_balance), 0) AS total_debt,
              COALESCE(SUM(CASE WHEN debt_type = 'credit_card' THEN outstanding_balance ELSE 0 END), 0) AS credit_card_debt,
              COALESCE(SUM(CASE WHEN debt_type <> 'credit_card' THEN outstanding_balance ELSE 0 END), 0) AS loan_debt
       FROM debts
       WHERE user_id = ? AND status = 'active'`,
      [userId]
    );
    const totalDebt = toNum(debtRows[0]?.total_debt);

    // Net Worth = Assets - Liabilities (kept separate from Spendable Balance per PDF)
    const totalAssets = totalAccountAssets + fdPrincipal;
    const netWorth = totalAssets - totalDebt;

    // 4. Period Income & Expense (strictly EXCLUDES internal transfers & debt settlements!)
    const [totalsRows] = await pool.execute(
      `SELECT
         COALESCE(SUM(CASE WHEN tx_type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN tx_type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense,
         COALESCE(SUM(CASE WHEN tx_type = 'income' THEN 1 ELSE 0 END), 0) AS income_count,
         COALESCE(SUM(CASE WHEN tx_type = 'expense' THEN 1 ELSE 0 END), 0) AS expense_count
       FROM transactions
       WHERE user_id = ? AND transaction_date BETWEEN ? AND ?`,
      [userId, range.startUtc, range.endUtc]
    );
    const totalIncome = toNum(totalsRows[0]?.total_income);
    const totalExpense = toNum(totalsRows[0]?.total_expense);
    const incomeCount = Number(totalsRows[0]?.income_count || 0);
    const expenseCount = Number(totalsRows[0]?.expense_count || 0);
    const usagePercent =
      totalIncome > 0 ? Math.min(100, Math.round((totalExpense / totalIncome) * 100)) : totalExpense > 0 ? 100 : 0;

    // 5. Budget scaled by selected period (Day / Month / Year)
    const [budgetRows] = await pool.execute(
      `SELECT COALESCE(SUM(limit_amount), 0) AS total_budget
       FROM budgets
       WHERE user_id = ? AND budget_year = ? AND budget_month = ?`,
      [userId, range.year, range.month]
    );
    const monthlyBudget = toNum(budgetRows[0]?.total_budget);
    const daysInSelectedMonth = getDaysInMonth(range.year, range.month);
    const periodBudget =
      monthlyBudget > 0
        ? range.period === 'day'
          ? monthlyBudget / daysInSelectedMonth
          : range.period === 'year'
          ? monthlyBudget * 12
          : monthlyBudget
        : null;
    const periodRemainingBudget = periodBudget !== null ? Math.max(0, periodBudget - totalExpense) : null;

    const [currentMonthExpenseRows] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) AS spent
       FROM transactions
       WHERE user_id = ? AND tx_type = 'expense'
         AND transaction_date BETWEEN ? AND ?`,
      [
        userId,
        buildPeriodRange('month').startUtc,
        buildPeriodRange('month').endUtc,
      ]
    );
    const currentMonthSpent = toNum(currentMonthExpenseRows[0]?.spent);
    const remainingBudget = monthlyBudget > 0 ? Math.max(0, monthlyBudget - currentMonthSpent) : null;

    // 6. Upcoming essential recurring bills for Safe-to-Spend calculation
    const [essentialRows] = await pool.execute(
      `SELECT COALESCE(SUM(amount), 0) AS essential_total
       FROM recurring_rules
       WHERE user_id = ? AND is_active = 1 AND is_essential = 1 AND tx_type IN ('expense', 'debt_settlement')
         AND YEAR(next_run_date) = ? AND MONTH(next_run_date) = ?`,
      [userId, currentColombo.year, currentColombo.month]
    );
    const upcomingEssentialBills = toNum(essentialRows[0]?.essential_total);
    const remainingDays = getRemainingDaysInCurrentMonth();
    const safeToSpend = Math.max(0, spendableBalance - upcomingEssentialBills) / remainingDays;

    // 7. Savings Goals Progress
    const [goalRows] = await pool.execute(
      `SELECT COALESCE(SUM(target_amount), 0) AS target_total,
              COALESCE(SUM(current_amount), 0) AS saved_total,
              COUNT(*) AS goal_count
       FROM savings_goals
       WHERE user_id = ? AND status = 'active'`,
      [userId]
    );

    // 8. Expense Category Breakdown (for Donut/Pie Chart)
    const [expenseCategoryRows] = await pool.execute(
      `SELECT COALESCE(c.name, 'Uncategorized') AS name,
              COALESCE(c.color, '#64748B') AS color,
              COALESCE(SUM(t.amount), 0) AS value
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ? AND t.tx_type = 'expense'
         AND t.transaction_date BETWEEN ? AND ?
       GROUP BY c.id, c.name, c.color
       ORDER BY value DESC`,
      [userId, range.startUtc, range.endUtc]
    );

    // 9. Income vs Expense Trend (grouped by day in month, month in year, or hour-pair in day)
    let trendRows = [];
    if (range.period === 'year') {
      const [rows] = await pool.execute(
        `SELECT MONTH(CONVERT_TZ(transaction_date, '+00:00', '+05:30')) AS bucket,
                COALESCE(SUM(CASE WHEN tx_type = 'income' THEN amount ELSE 0 END), 0) AS income,
                COALESCE(SUM(CASE WHEN tx_type = 'expense' THEN amount ELSE 0 END), 0) AS expense
         FROM transactions
         WHERE user_id = ? AND transaction_date BETWEEN ? AND ?
         GROUP BY bucket
         ORDER BY bucket ASC`,
        [userId, range.startUtc, range.endUtc]
      );
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const map = new Map(rows.map((r) => [Number(r.bucket), r]));
      trendRows = months.map((label, idx) => ({
        label,
        income: toNum(map.get(idx + 1)?.income),
        expense: toNum(map.get(idx + 1)?.expense),
      }));
    } else if (range.period === 'day') {
      trendRows = [{ label: range.label, income: totalIncome, expense: totalExpense }];
    } else {
      const [rows] = await pool.execute(
        `SELECT DAY(CONVERT_TZ(transaction_date, '+00:00', '+05:30')) AS bucket,
                COALESCE(SUM(CASE WHEN tx_type = 'income' THEN amount ELSE 0 END), 0) AS income,
                COALESCE(SUM(CASE WHEN tx_type = 'expense' THEN amount ELSE 0 END), 0) AS expense
         FROM transactions
         WHERE user_id = ? AND transaction_date BETWEEN ? AND ?
         GROUP BY bucket
         ORDER BY bucket ASC`,
        [userId, range.startUtc, range.endUtc]
      );
      trendRows = rows.map((r) => ({
        label: `Day ${r.bucket}`,
        income: toNum(r.income),
        expense: toNum(r.expense),
      }));
    }

    // 10. Recent Transactions (with optional search & type filter)
    const txParams = [userId, range.startUtc, range.endUtc];
    let txFilterSql = '';

    if (['income', 'expense', 'transfer', 'debt_settlement'].includes(txTypeFilter)) {
      txFilterSql += ' AND t.tx_type = ?';
      txParams.push(txTypeFilter);
    }

    if (search) {
      txFilterSql += ' AND (t.title LIKE ? OR c.name LIKE ? OR a.name LIKE ?)';
      const likeTerm = `%${search}%`;
      txParams.push(likeTerm, likeTerm, likeTerm);
    }

    const [recentRows] = await pool.execute(
      `SELECT t.id, t.uuid, t.tx_type, t.title, t.amount, t.transaction_date,
              t.is_auto_generated, t.status, t.sync_status, t.notes,
              c.name AS category_name, c.color AS category_color,
              a.name AS account_name,
              da.name AS destination_account_name
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       INNER JOIN accounts a ON a.id = t.account_id
       LEFT JOIN accounts da ON da.id = t.destination_account_id
       WHERE t.user_id = ? AND t.transaction_date BETWEEN ? AND ? ${txFilterSql}
       ORDER BY t.transaction_date DESC, t.id DESC
       LIMIT 20`,
      txParams
    );

    // 11. Available Categories for Quick Add modal
    const [categories] = await pool.execute(
      `SELECT id, name, type, color, icon
       FROM categories
       WHERE (user_id IS NULL OR user_id = ?) AND is_active = 1
       ORDER BY type ASC, name ASC`,
      [userId]
    );

    // 12. Period-Filtered Reminders (Recurring Bills, Debt/Credit Card Due Dates, FD Interest Payouts)
    const [recurringRows] = await pool.execute(
      `SELECT id, uuid, title, rule_type, tx_type, amount, frequency, day_of_month,
              next_run_date, is_essential
       FROM recurring_rules
       WHERE user_id = ? AND is_active = 1`,
      [userId]
    );

    const [activeDebtDetails] = await pool.execute(
      `SELECT id, uuid, name, lender_name, debt_type, outstanding_balance,
              minimum_payment, due_day
       FROM debts
       WHERE user_id = ? AND status = 'active' AND due_day IS NOT NULL AND outstanding_balance > 0`,
      [userId]
    );

    const [activeFdDetails] = await pool.execute(
      `SELECT id, uuid, name, bank_name, principal_amount, interest_rate,
              payout_frequency, next_payout_date
       FROM fixed_deposits
       WHERE user_id = ? AND status = 'active' AND next_payout_date IS NOT NULL`,
      [userId]
    );

    const reminders = [];
    const targetYear = range.year;
    const targetMonth = range.month;
    const targetDay = range.day;
    const isDateInRange = (isoDate) => {
      const [ry, rm, rd] = isoDate.split('-').map(Number);
      if (range.period === 'day') return ry === targetYear && rm === targetMonth && rd === targetDay;
      if (range.period === 'month') return ry === targetYear && rm === targetMonth;
      return ry === targetYear;
    };

    const normalizeDateStr = (val) => {
      if (!val) return null;
      if (val instanceof Date) {
        return toIsoDate(val.getFullYear(), val.getMonth() + 1, val.getDate());
      }
      return String(val).slice(0, 10);
    };

    // Recurring rules
    for (const rule of recurringRows) {
      const kind = rule.tx_type === 'income' ? 'receivable' : 'payable';
      const nextStr = normalizeDateStr(rule.next_run_date);
      let dueDate = nextStr;

      if (rule.frequency === 'monthly' && rule.day_of_month) {
        if (range.period === 'month' || range.period === 'day') {
          dueDate = toIsoDate(targetYear, targetMonth, resolveDayInMonth(targetYear, targetMonth, rule.day_of_month));
        } else if (range.period === 'year' && nextStr) {
          const [, nm] = nextStr.split('-').map(Number);
          dueDate = toIsoDate(targetYear, nm, resolveDayInMonth(targetYear, nm, rule.day_of_month));
        }
      }

      if (dueDate && isDateInRange(dueDate)) {
        reminders.push({
          id: `rule-${rule.id}`,
          title: rule.title,
          category: rule.rule_type,
          kind,
          amount: toNum(rule.amount),
          dueDate,
          daysUntil: diffDaysFromToday(dueDate, currentColombo),
          isEssential: Boolean(rule.is_essential),
          note: rule.frequency === 'monthly' ? 'Monthly recurring' : 'Scheduled recurring',
        });
      }
    }

    // Active Debt / Credit Card due dates
    for (const debt of activeDebtDetails) {
      let dueDate = toIsoDate(
        targetYear,
        targetMonth,
        resolveDayInMonth(targetYear, targetMonth, debt.due_day)
      );
      if (range.period === 'year') {
        // Show the next upcoming due date within the selected year
        const monthToUse = currentColombo.year === targetYear ? currentColombo.month : 1;
        dueDate = toIsoDate(
          targetYear,
          monthToUse,
          resolveDayInMonth(targetYear, monthToUse, debt.due_day)
        );
      }

      if (isDateInRange(dueDate)) {
        const payAmount = toNum(debt.minimum_payment) > 0 ? toNum(debt.minimum_payment) : toNum(debt.outstanding_balance);
        reminders.push({
          id: `debt-${debt.id}`,
          title: debt.name,
          category: debt.debt_type === 'credit_card' ? 'credit_card' : 'loan',
          kind: 'payable',
          amount: payAmount,
          dueDate,
          daysUntil: diffDaysFromToday(dueDate, currentColombo),
          isEssential: true,
          note:
            debt.debt_type === 'credit_card'
              ? `Min payment · Balance ${toNum(debt.outstanding_balance).toFixed(2)}`
              : `Loan payment · Due day ${debt.due_day}`,
        });
      }
    }

    // Fixed Deposit upcoming interest payouts
    for (const fd of activeFdDetails) {
      const payoutStr = normalizeDateStr(fd.next_payout_date);
      if (payoutStr && isDateInRange(payoutStr)) {
        const monthlyEst = (toNum(fd.principal_amount) * (toNum(fd.interest_rate) / 100)) / 12;
        reminders.push({
          id: `fd-${fd.id}`,
          title: `${fd.name} Interest Payout`,
          category: 'fd_interest',
          kind: 'receivable',
          amount: Number(monthlyEst.toFixed(2)),
          dueDate: payoutStr,
          daysUntil: diffDaysFromToday(payoutStr, currentColombo),
          isEssential: false,
          note: `${fd.bank_name} · ${toNum(fd.interest_rate)}% p.a.`,
        });
      }
    }

    // Sort: payables due soonest first, then receivables
    reminders.sort((a, b) => {
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.kind !== b.kind) return a.kind === 'payable' ? -1 : 1;
      return b.amount - a.amount;
    });

    const remindersSummary = {
      count: reminders.length,
      payableCount: reminders.filter((r) => r.kind === 'payable').length,
      payableTotal: reminders
        .filter((r) => r.kind === 'payable')
        .reduce((sum, r) => sum + r.amount, 0),
      receivableTotal: reminders
        .filter((r) => r.kind === 'receivable')
        .reduce((sum, r) => sum + r.amount, 0),
    };

    const notifications = reminders
      .filter((r) => r.daysUntil >= 0 && r.daysUntil <= 14)
      .slice(0, 6)
      .map((r) => ({
        id: r.id,
        title: r.title,
        detail:
          r.daysUntil === 0
            ? `Due today · ${req.user.currency_code || 'LKR'} ${r.amount.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`
            : `Due in ${r.daysUntil} day${r.daysUntil === 1 ? '' : 's'} · ${req.user.currency_code || 'LKR'} ${r.amount.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`,
        type: r.kind === 'payable' ? 'warning' : 'income',
      }));

    return res.status(200).json({
      success: true,
      source: 'database',
      data: {
        period: range.period,
        periodLabel: range.label,
        timezone: 'Asia/Colombo',
        summary: {
          spendableBalance,
          safeToSpend,
          remainingDays,
          upcomingEssentialBills,
          totalIncome,
          totalExpense,
          incomeCount,
          expenseCount,
          usagePercent,
          netCashflow: totalIncome - totalExpense,
          bankBalance,
          cashBalance,
          savingsBalance,
          fdPrincipal,
          fdCount,
          fdNextPayoutDate: fdRows[0]?.next_payout_date || null,
          totalDebt,
          creditCardDebt: toNum(debtRows[0]?.credit_card_debt),
          loanDebt: toNum(debtRows[0]?.loan_debt),
          debtCount: Number(debtRows[0]?.debt_count || 0),
          totalAssets,
          netWorth,
          monthlyBudget: monthlyBudget > 0 ? monthlyBudget : null,
          remainingBudget,
          periodBudget,
          periodRemainingBudget,
          currentMonthSpent,
          goalsSavedTotal: toNum(goalRows[0]?.saved_total),
          goalsTargetTotal: toNum(goalRows[0]?.target_total),
          goalsCount: Number(goalRows[0]?.goal_count || 0),
        },
        incomeExpenseTrend: trendRows,
        expenseByCategory: expenseCategoryRows.map((row) => ({
          name: row.name,
          color: row.color,
          value: toNum(row.value),
        })),
        recentTransactions: recentRows.map((tx) => ({
          id: tx.id,
          uuid: tx.uuid,
          txType: tx.tx_type,
          title: tx.title,
          amount: toNum(tx.amount),
          transactionDate: tx.transaction_date,
          categoryName: tx.category_name || (tx.tx_type === 'transfer' ? 'Internal Transfer' : tx.tx_type === 'debt_settlement' ? 'Debt Settlement' : 'Uncategorized'),
          categoryColor: tx.category_color || '#64748B',
          accountName: tx.account_name,
          destinationAccountName: tx.destination_account_name,
          isAutoGenerated: Boolean(tx.is_auto_generated),
          status: tx.status,
          syncStatus: tx.sync_status,
          notes: tx.notes,
        })),
        accounts: accounts.map((a) => ({
          id: a.id,
          uuid: a.uuid,
          name: a.name,
          providerName: a.provider_name,
          accountType: a.account_type,
          label: a.label,
          lastFourDigits: a.last_four_digits,
          currentBalance: toNum(a.current_balance),
          isSpendable: Boolean(a.is_spendable),
        })),
        categories,
        reminders,
        remindersSummary,
        notifications,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createQuickTransaction(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const userId = req.user.id;
    const data = parseOrThrow(quickTransactionSchema, req.body);
    const txUuid = data.uuid || crypto.randomUUID();
    const txDate = data.transactionDate
      ? new Date(data.transactionDate).toISOString().slice(0, 19).replace('T', ' ')
      : new Date().toISOString().slice(0, 19).replace('T', ' ');

    await connection.beginTransaction();

    // Duplicate prevention via UUID (PDF Section 5.4)
    const [existingTx] = await connection.execute(
      'SELECT id FROM transactions WHERE uuid = ? AND user_id = ? LIMIT 1',
      [txUuid, userId]
    );
    if (existingTx.length > 0) {
      await connection.rollback();
      return res.status(200).json({
        success: true,
        duplicatePrevented: true,
        message: 'Transaction already recorded.',
      });
    }

    // Verify source account ownership
    const [sourceRows] = await connection.execute(
      'SELECT id, current_balance FROM accounts WHERE id = ? AND user_id = ? AND status = "active" LIMIT 1 FOR UPDATE',
      [data.accountId, userId]
    );
    if (sourceRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Selected source account was not found.',
      });
    }

    if (data.txType === 'income') {
      await connection.execute(
        'UPDATE accounts SET current_balance = current_balance + ? WHERE id = ? AND user_id = ?',
        [data.amount, data.accountId, userId]
      );
    } else if (data.txType === 'expense') {
      await connection.execute(
        'UPDATE accounts SET current_balance = current_balance - ? WHERE id = ? AND user_id = ?',
        [data.amount, data.accountId, userId]
      );
    } else if (data.txType === 'transfer') {
      // Verify destination account ownership
      const [destRows] = await connection.execute(
        'SELECT id FROM accounts WHERE id = ? AND user_id = ? AND status = "active" LIMIT 1 FOR UPDATE',
        [data.destinationAccountId, userId]
      );
      if (destRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Selected destination account was not found.',
        });
      }

      // Atomic transfer: update both balances together inside DB transaction (PDF Section 8)
      await connection.execute(
        'UPDATE accounts SET current_balance = current_balance - ? WHERE id = ? AND user_id = ?',
        [data.amount, data.accountId, userId]
      );
      await connection.execute(
        'UPDATE accounts SET current_balance = current_balance + ? WHERE id = ? AND user_id = ?',
        [data.amount, data.destinationAccountId, userId]
      );
    } else if (data.txType === 'debt_settlement') {
      await connection.execute(
        'UPDATE accounts SET current_balance = current_balance - ? WHERE id = ? AND user_id = ?',
        [data.amount, data.accountId, userId]
      );
      if (data.debtId) {
        await connection.execute(
          'UPDATE debts SET outstanding_balance = GREATEST(0, outstanding_balance - ?) WHERE id = ? AND user_id = ?',
          [data.amount, data.debtId, userId]
        );
      }
    }

    const [insertResult] = await connection.execute(
      `INSERT INTO transactions
         (uuid, user_id, account_id, destination_account_id, category_id, debt_id,
          tx_type, title, amount, transaction_date, notes, is_auto_generated, status, sync_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed', 'synced')`,
      [
        txUuid,
        userId,
        data.accountId,
        data.txType === 'transfer' ? data.destinationAccountId : null,
        data.txType === 'income' || data.txType === 'expense' ? data.categoryId : null,
        data.debtId || null,
        data.txType,
        data.title,
        data.amount,
        txDate,
        data.notes || null,
      ]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: `${data.txType === 'transfer' ? 'Internal transfer' : 'Transaction'} saved successfully.`,
      data: {
        id: insertResult.insertId,
        uuid: txUuid,
      },
    });
  } catch (err) {
    await connection.rollback();
    return next(err);
  } finally {
    connection.release();
  }
}
