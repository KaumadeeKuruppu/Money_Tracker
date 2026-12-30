-- ============================================================================
-- Default System Categories (matches PDF Section 3.2 & 3.3)
-- user_id IS NULL indicates shared default categories available to all users.
-- Safe to run multiple times without creating duplicates.
-- ============================================================================

USE money_tracker;

INSERT INTO categories (user_id, name, type, color, icon, is_default)
SELECT NULL, seed.name, seed.type, seed.color, seed.icon, 1
FROM (
  -- Default Expense Categories (13 from PDF)
  SELECT 'Food' AS name, 'expense' AS type, '#DC5252' AS color, 'utensils' AS icon
  UNION ALL SELECT 'Transport', 'expense', '#F59E0B', 'car'
  UNION ALL SELECT 'Housing', 'expense', '#1E3A5F', 'home'
  UNION ALL SELECT 'Electricity', 'expense', '#EAB308', 'zap'
  UNION ALL SELECT 'Water', 'expense', '#0EA5E9', 'droplets'
  UNION ALL SELECT 'Internet', 'expense', '#6366F1', 'wifi'
  UNION ALL SELECT 'Shopping', 'expense', '#EC4899', 'shopping-bag'
  UNION ALL SELECT 'Health', 'expense', '#14B8A6', 'heart-pulse'
  UNION ALL SELECT 'Education', 'expense', '#8B5CF6', 'graduation-cap'
  UNION ALL SELECT 'Entertainment', 'expense', '#F97316', 'film'
  UNION ALL SELECT 'Personal Care', 'expense', '#10B981', 'sparkles'
  UNION ALL SELECT 'Family', 'expense', '#06B6D4', 'users'
  UNION ALL SELECT 'Other', 'expense', '#64748B', 'tag'
  -- Default Income Categories
  UNION ALL SELECT 'Salary', 'income', '#16A36A', 'briefcase'
  UNION ALL SELECT 'Freelance', 'income', '#14B8A6', 'laptop'
  UNION ALL SELECT 'FD Interest', 'income', '#0EA5E9', 'landmark'
  UNION ALL SELECT 'Side Income', 'income', '#10B981', 'trending-up'
  UNION ALL SELECT 'Gift / Cash', 'income', '#22C55E', 'gift'
  UNION ALL SELECT 'Other Income', 'income', '#64748B', 'plus-circle'
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM categories c
  WHERE c.user_id IS NULL AND c.name = seed.name AND c.type = seed.type
);
