/**
 * Optional local development demo seeder.
 * Reads demo credentials from backend/.env (never hardcoded in production code).
 * Run from /backend folder: npm run seed:demo
 */
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import '../config/env.js';

async function seedDemo() {
  const email = (process.env.DEMO_USER_EMAIL || '').trim().toLowerCase();
  const password = process.env.DEMO_USER_PASSWORD || '';
  const fullName = (process.env.DEMO_USER_NAME || 'Demo User').trim();

  if (!email || !password) {
    console.error('Please set DEMO_USER_EMAIL and DEMO_USER_PASSWORD in backend/.env first.');
    process.exit(1);
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      console.log(`Demo user (${email}) already exists. Skipping duplicate seed.`);
      await connection.rollback();
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [userRes] = await connection.execute(
      `INSERT INTO users (uuid, full_name, email, password_hash, currency_code, timezone)
       VALUES (?, ?, ?, ?, 'LKR', 'Asia/Colombo')`,
      [crypto.randomUUID(), fullName, email, passwordHash]
    );
    const userId = userRes.insertId;

    // Sample accounts (smaller realistic test values)
    const [bankRes] = await connection.execute(
      `INSERT INTO accounts (uuid, user_id, name, provider_name, account_type, label, last_four_digits, opening_balance, current_balance, is_spendable)
       VALUES (?, ?, 'Commercial Bank', 'Commercial Bank', 'bank', 'Salary & Daily', '4821', 35000.00, 45000.00, 1)`,
      [crypto.randomUUID(), userId]
    );
    const [cashRes] = await connection.execute(
      `INSERT INTO accounts (uuid, user_id, name, provider_name, account_type, label, opening_balance, current_balance, is_spendable)
       VALUES (?, ?, 'Cash Wallet', 'Personal', 'cash', 'Pocket Cash', 3000.00, 5500.00, 1)`,
      [crypto.randomUUID(), userId]
    );
    const [savingsRes] = await connection.execute(
      `INSERT INTO accounts (uuid, user_id, name, provider_name, account_type, label, last_four_digits, opening_balance, current_balance, is_spendable)
       VALUES (?, ?, 'Emergency Savings', 'Sampath Bank', 'savings', 'Locked', '9034', 50000.00, 60000.00, 0)`,
      [crypto.randomUUID(), userId]
    );

    // Fetch default categories
    const [cats] = await connection.execute('SELECT id, name, type FROM categories WHERE user_id IS NULL');
    const catId = (name, type) => cats.find((c) => c.name === name && c.type === type)?.id || null;

    // Sample Fixed Deposit (excluded from spendable)
    await connection.execute(
      `INSERT INTO fixed_deposits (uuid, user_id, name, bank_name, principal_amount, interest_rate, start_date, maturity_date, payout_frequency, next_payout_date, estimated_maturity_amount)
       VALUES (?, ?, '12-Month FD #01', 'BOC Bank', 100000.00, 9.500, DATE_SUB(CURDATE(), INTERVAL 60 DAY), DATE_ADD(CURDATE(), INTERVAL 305 DAY), 'monthly', DATE_ADD(CURDATE(), INTERVAL 11 DAY), 109500.00)`,
      [crypto.randomUUID(), userId]
    );

    // Sample Debt & Credit Card
    await connection.execute(
      `INSERT INTO debts (uuid, user_id, name, lender_name, debt_type, credit_limit, original_amount, outstanding_balance, interest_rate, minimum_payment, due_day)
       VALUES
         (?, ?, 'Sampath Credit Card', 'Sampath Bank', 'credit_card', 50000.00, 8500.00, 8500.00, 24.000, 1500.00, 25),
         (?, ?, 'Personal Loan', 'HNB', 'personal_loan', NULL, 40000.00, 25000.00, 12.500, 3500.00, 5)`,
      [crypto.randomUUID(), userId, crypto.randomUUID(), userId]
    );

    // Sample Savings Goal
    await connection.execute(
      `INSERT INTO savings_goals (uuid, user_id, goal_name, target_amount, current_amount, target_date, is_emergency_fund)
       VALUES (?, ?, 'Emergency Fund', 100000.00, 60000.00, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 1)`,
      [crypto.randomUUID(), userId]
    );

    // Sample Recurring Rules (power the Reminders card on the Home Dashboard)
    await connection.execute(
      `INSERT INTO recurring_rules
         (uuid, user_id, title, rule_type, tx_type, account_id, category_id, amount, frequency, day_of_month, next_run_date, is_essential, is_active, notes)
       VALUES
         (?, ?, 'Room Rent', 'rent', 'expense', ?, ?, 15000.00, 'monthly', 1, DATE_ADD(CURDATE(), INTERVAL 2 DAY), 1, 1, 'Monthly rent'),
         (?, ?, 'CEB Electricity Bill', 'utility', 'expense', ?, ?, 2200.00, 'monthly', DAY(CURDATE()), CURDATE(), 1, 1, 'Due today'),
         (?, ?, 'Fiber Broadband Bill', 'utility', 'expense', ?, ?, 1800.00, 'monthly', 31, DATE_ADD(CURDATE(), INTERVAL 1 DAY), 1, 1, 'Monthly internet'),
         (?, ?, 'Monthly Salary', 'salary', 'income', ?, ?, 65000.00, 'monthly', 25, DATE_ADD(CURDATE(), INTERVAL 26 DAY), 0, 1, 'Auto salary credit')`,
      [
        crypto.randomUUID(), userId, bankRes.insertId, catId('Housing', 'expense'),
        crypto.randomUUID(), userId, bankRes.insertId, catId('Electricity', 'expense'),
        crypto.randomUUID(), userId, bankRes.insertId, catId('Internet', 'expense'),
        crypto.randomUUID(), userId, bankRes.insertId, catId('Salary', 'income'),
      ]
    );

    // Sample Transactions in current month
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000).toISOString().slice(0, 19).replace('T', ' ');

    const txRows = [
      [bankRes.insertId, null, catId('Salary', 'income'), 'income', 'Monthly Salary', 65000.00, daysAgo(12), 1, 'auto_added'],
      [bankRes.insertId, null, catId('Freelance', 'income'), 'income', 'Freelance UI Task', 12000.00, daysAgo(6), 0, 'completed'],
      [bankRes.insertId, null, catId('FD Interest', 'income'), 'income', 'Monthly FD Interest Payout', 790.00, daysAgo(4), 1, 'auto_added'],
      [bankRes.insertId, null, catId('Housing', 'expense'), 'expense', 'Room Rent', 15000.00, daysAgo(10), 0, 'completed'],
      [cashRes.insertId, null, catId('Food', 'expense'), 'expense', 'Groceries & Supermarket', 4500.00, daysAgo(3), 0, 'completed'],
      [bankRes.insertId, null, catId('Electricity', 'expense'), 'expense', 'CEB Electricity Bill', 2200.00, daysAgo(5), 0, 'completed'],
      [bankRes.insertId, null, catId('Internet', 'expense'), 'expense', 'Fiber Broadband Bill', 1800.00, daysAgo(7), 0, 'completed'],
      [cashRes.insertId, null, catId('Transport', 'expense'), 'expense', 'Fuel & Commute', 3000.00, daysAgo(2), 0, 'completed'],
      [cashRes.insertId, null, catId('Food', 'expense'), 'expense', 'Lunch & Coffee', 650.00, daysAgo(0), 0, 'completed'],
      [bankRes.insertId, savingsRes.insertId, null, 'transfer', 'Transfer to Emergency Savings', 5000.00, daysAgo(9), 0, 'completed'],
      [bankRes.insertId, null, null, 'debt_settlement', 'Credit Card Repayment', 2500.00, daysAgo(1), 0, 'completed'],
    ];

    for (const [accId, destId, cId, type, title, amt, dt, isAuto, status] of txRows) {
      await connection.execute(
        `INSERT INTO transactions
           (uuid, user_id, account_id, destination_account_id, category_id, tx_type, title, amount, transaction_date, is_auto_generated, status, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')`,
        [crypto.randomUUID(), userId, accId, destId, cId, type, title, amt, dt, isAuto, status]
      );
    }

    await connection.commit();
    console.log(`Seeded demo account (${email}) with sample accounts, FD, debts, goals, and transactions.`);
  } catch (err) {
    await connection.rollback();
    console.error('Demo seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

seedDemo();
