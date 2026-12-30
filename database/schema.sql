-- ============================================================================
-- Personal Money Tracker - MySQL Relational Database Schema
-- Storage Engine: InnoDB | Charset: utf8mb4
-- Currency Rule: DECIMAL(14,2) for all financial amounts (never FLOAT/DOUBLE)
-- Timezone Rule: Store timestamps in UTC/consistent format; display in Asia/Colombo
-- Security Rule: Never store plain-text passwords, PINs, or full bank account numbers
-- ============================================================================

CREATE DATABASE IF NOT EXISTS money_tracker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE money_tracker;

-- 1. Users (Multi-user architecture foundation)
CREATE TABLE IF NOT EXISTS users (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid              CHAR(36) NOT NULL,
  full_name         VARCHAR(120) NOT NULL,
  email             VARCHAR(191) NOT NULL,
  password_hash     VARCHAR(255) NOT NULL,
  currency_code     CHAR(3) NOT NULL DEFAULT 'LKR',
  timezone          VARCHAR(64) NOT NULL DEFAULT 'Asia/Colombo',
  theme_preference  ENUM('light', 'dark', 'system') NOT NULL DEFAULT 'system',
  is_active         TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at     DATETIME NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_uuid (uuid),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Password Reset Tokens (Stores SHA-256 hash of token, never plain token)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  token_hash  CHAR(64) NOT NULL,
  expires_at  DATETIME NOT NULL,
  used_at     DATETIME NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_reset_token_hash (token_hash),
  KEY idx_reset_user (user_id),
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Accounts (Bank, Cash Wallet, Savings, Digital Wallet, Other)
-- Full account numbers and PINs MUST NOT be stored (only optional last 4 digits)
CREATE TABLE IF NOT EXISTS accounts (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid             CHAR(36) NOT NULL,
  user_id          INT UNSIGNED NOT NULL,
  name             VARCHAR(120) NOT NULL,
  provider_name    VARCHAR(120) NULL,
  account_type     ENUM('bank', 'cash', 'savings', 'digital_wallet', 'other') NOT NULL,
  label            VARCHAR(60) NULL,
  last_four_digits CHAR(4) NULL,
  opening_balance  DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  current_balance  DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  is_spendable     TINYINT(1) NOT NULL DEFAULT 1,
  status           ENUM('active', 'inactive', 'archived') NOT NULL DEFAULT 'active',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_accounts_uuid (uuid),
  KEY idx_accounts_user (user_id),
  KEY idx_accounts_user_type (user_id, account_type, status),
  CONSTRAINT fk_accounts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Categories (System defaults have user_id = NULL; custom user categories have user_id set)
CREATE TABLE IF NOT EXISTS categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NULL,
  name        VARCHAR(80) NOT NULL,
  type        ENUM('income', 'expense') NOT NULL,
  color       CHAR(7) NOT NULL DEFAULT '#14B8A6',
  icon        VARCHAR(40) NULL,
  is_default  TINYINT(1) NOT NULL DEFAULT 0,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_categories_user_type (user_id, type),
  CONSTRAINT fk_categories_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Debts & Credit Cards
CREATE TABLE IF NOT EXISTS debts (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid                CHAR(36) NOT NULL,
  user_id             INT UNSIGNED NOT NULL,
  name                VARCHAR(120) NOT NULL,
  lender_name         VARCHAR(120) NULL,
  debt_type           ENUM('credit_card', 'personal_loan', 'borrowed_money', 'other') NOT NULL,
  credit_limit        DECIMAL(14,2) NULL,
  original_amount     DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  outstanding_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  interest_rate       DECIMAL(6,3) NOT NULL DEFAULT 0.000,
  minimum_payment     DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  due_day             TINYINT UNSIGNED NULL,
  status              ENUM('active', 'paid_off', 'closed') NOT NULL DEFAULT 'active',
  notes               TEXT NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_debts_uuid (uuid),
  KEY idx_debts_user (user_id, status),
  CONSTRAINT fk_debts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Fixed Deposits (FD Vault - principal kept separate from spendable cash)
CREATE TABLE IF NOT EXISTS fixed_deposits (
  id                        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid                      CHAR(36) NOT NULL,
  user_id                   INT UNSIGNED NOT NULL,
  name                      VARCHAR(120) NOT NULL,
  bank_name                 VARCHAR(120) NOT NULL,
  principal_amount          DECIMAL(14,2) NOT NULL,
  interest_rate             DECIMAL(6,3) NOT NULL,
  interest_calc_method      ENUM('simple', 'compound_monthly', 'compound_annually') NOT NULL DEFAULT 'simple',
  start_date                DATE NOT NULL,
  maturity_date             DATE NOT NULL,
  payout_frequency          ENUM('monthly', 'quarterly', 'semi_annually', 'annually', 'at_maturity') NOT NULL DEFAULT 'at_maturity',
  next_payout_date          DATE NULL,
  estimated_maturity_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  auto_renewal              TINYINT(1) NOT NULL DEFAULT 0,
  payout_instructions       VARCHAR(255) NULL,
  status                    ENUM('active', 'matured', 'closed') NOT NULL DEFAULT 'active',
  notes                     TEXT NULL,
  created_at                TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_fd_uuid (uuid),
  KEY idx_fd_user_status (user_id, status),
  KEY idx_fd_maturity (user_id, maturity_date),
  CONSTRAINT fk_fd_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Recurring Financial Rules (Salary, FD Interest, Rent, Bills, Loan Payments)
CREATE TABLE IF NOT EXISTS recurring_rules (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid             CHAR(36) NOT NULL,
  user_id          INT UNSIGNED NOT NULL,
  title            VARCHAR(140) NOT NULL,
  rule_type        ENUM('salary', 'fd_interest', 'rent', 'loan_payment', 'utility', 'other_income', 'other_expense') NOT NULL,
  tx_type          ENUM('income', 'expense', 'debt_settlement') NOT NULL,
  account_id       INT UNSIGNED NOT NULL,
  category_id      INT UNSIGNED NULL,
  fixed_deposit_id INT UNSIGNED NULL,
  debt_id          INT UNSIGNED NULL,
  amount           DECIMAL(14,2) NOT NULL,
  frequency        ENUM('daily', 'weekly', 'monthly', 'quarterly', 'yearly') NOT NULL DEFAULT 'monthly',
  day_of_month     TINYINT UNSIGNED NULL,
  next_run_date    DATE NOT NULL,
  is_essential     TINYINT(1) NOT NULL DEFAULT 0,
  is_active        TINYINT(1) NOT NULL DEFAULT 1,
  notes            TEXT NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_recurring_uuid (uuid),
  KEY idx_recurring_user_next (user_id, is_active, next_run_date),
  CONSTRAINT fk_recurring_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_recurring_account FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE RESTRICT,
  CONSTRAINT fk_recurring_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
  CONSTRAINT fk_recurring_fd FOREIGN KEY (fixed_deposit_id) REFERENCES fixed_deposits (id) ON DELETE SET NULL,
  CONSTRAINT fk_recurring_debt FOREIGN KEY (debt_id) REFERENCES debts (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Transactions (Income, Expense, Internal Transfer, Debt Settlement)
-- Transfers & debt_settlement MUST NOT be counted as income or expense in reports
CREATE TABLE IF NOT EXISTS transactions (
  id                     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid                   CHAR(36) NOT NULL,
  user_id                INT UNSIGNED NOT NULL,
  account_id             INT UNSIGNED NOT NULL,
  destination_account_id INT UNSIGNED NULL,
  category_id            INT UNSIGNED NULL,
  debt_id                INT UNSIGNED NULL,
  recurring_rule_id      INT UNSIGNED NULL,
  tx_type                ENUM('income', 'expense', 'transfer', 'debt_settlement') NOT NULL,
  title                  VARCHAR(160) NOT NULL,
  amount                 DECIMAL(14,2) NOT NULL,
  transaction_date       DATETIME NOT NULL,
  notes                  TEXT NULL,
  receipt_url            VARCHAR(500) NULL,
  is_auto_generated      TINYINT(1) NOT NULL DEFAULT 0,
  status                 ENUM('completed', 'pending', 'auto_added') NOT NULL DEFAULT 'completed',
  sync_status            ENUM('pending', 'syncing', 'synced', 'failed') NOT NULL DEFAULT 'synced',
  record_version         INT UNSIGNED NOT NULL DEFAULT 1,
  device_id              VARCHAR(100) NULL,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_transactions_uuid (uuid),
  KEY idx_tx_user_date (user_id, transaction_date),
  KEY idx_tx_user_type_date (user_id, tx_type, transaction_date),
  KEY idx_tx_user_category (user_id, category_id),
  KEY idx_tx_account (account_id),
  CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_tx_account FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE RESTRICT,
  CONSTRAINT fk_tx_dest_account FOREIGN KEY (destination_account_id) REFERENCES accounts (id) ON DELETE RESTRICT,
  CONSTRAINT fk_tx_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
  CONSTRAINT fk_tx_debt FOREIGN KEY (debt_id) REFERENCES debts (id) ON DELETE SET NULL,
  CONSTRAINT fk_tx_recurring FOREIGN KEY (recurring_rule_id) REFERENCES recurring_rules (id) ON DELETE SET NULL,
  CONSTRAINT chk_tx_amount_positive CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Recurring Runs (Duplicate prevention for scheduled automatic entries)
CREATE TABLE IF NOT EXISTS recurring_runs (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  recurring_rule_id  INT UNSIGNED NOT NULL,
  scheduled_for_date DATE NOT NULL,
  transaction_id     INT UNSIGNED NULL,
  status             ENUM('completed', 'skipped', 'failed') NOT NULL DEFAULT 'completed',
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_recurring_run_date (recurring_rule_id, scheduled_for_date),
  CONSTRAINT fk_runs_rule FOREIGN KEY (recurring_rule_id) REFERENCES recurring_rules (id) ON DELETE CASCADE,
  CONSTRAINT fk_runs_tx FOREIGN KEY (transaction_id) REFERENCES transactions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Monthly Category Budgets
CREATE TABLE IF NOT EXISTS budgets (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  category_id   INT UNSIGNED NULL,
  budget_year   SMALLINT UNSIGNED NOT NULL,
  budget_month  TINYINT UNSIGNED NOT NULL,
  limit_amount  DECIMAL(14,2) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_budget_user_cat_period (user_id, category_id, budget_year, budget_month),
  CONSTRAINT fk_budgets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_budgets_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Savings Goals & Emergency Fund Tracker
CREATE TABLE IF NOT EXISTS savings_goals (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid              CHAR(36) NOT NULL,
  user_id           INT UNSIGNED NOT NULL,
  goal_name         VARCHAR(120) NOT NULL,
  target_amount     DECIMAL(14,2) NOT NULL,
  current_amount    DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  target_date       DATE NULL,
  is_emergency_fund TINYINT(1) NOT NULL DEFAULT 0,
  status            ENUM('active', 'completed', 'paused') NOT NULL DEFAULT 'active',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_goals_uuid (uuid),
  KEY idx_goals_user (user_id, status),
  CONSTRAINT fk_goals_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Registered Sync Devices (Foundation for Hybrid Cloud + Offline Sync)
CREATE TABLE IF NOT EXISTS sync_devices (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  device_uuid   VARCHAR(100) NOT NULL,
  device_name   VARCHAR(120) NULL,
  platform      VARCHAR(60) NULL,
  last_sync_at  DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sync_device (user_id, device_uuid),
  CONSTRAINT fk_sync_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
