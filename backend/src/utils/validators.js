import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(191),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(100)
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/\d/, 'Password must include at least one number.'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
});

export const themeSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
});

export const quickTransactionSchema = z
  .object({
    uuid: z.string().uuid().optional(),
    txType: z.enum(['income', 'expense', 'transfer', 'debt_settlement']),
    title: z.string().trim().min(2, 'Title is required (min 2 characters).').max(160),
    amount: z.coerce
      .number({ invalid_type_error: 'Amount must be a valid number.' })
      .positive('Amount must be greater than zero.')
      .max(999999999999.99, 'Amount exceeds the maximum supported value.'),
    accountId: z.coerce.number().int().positive('Please select an account.'),
    destinationAccountId: z.coerce.number().int().positive().optional().nullable(),
    categoryId: z.coerce.number().int().positive().optional().nullable(),
    debtId: z.coerce.number().int().positive().optional().nullable(),
    transactionDate: z.string().optional(),
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.txType === 'transfer') {
      if (!data.destinationAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['destinationAccountId'],
          message: 'Please select a destination account for internal transfer.',
        });
      } else if (data.destinationAccountId === data.accountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['destinationAccountId'],
          message: 'Source and destination accounts must be different.',
        });
      }
    }
    if ((data.txType === 'income' || data.txType === 'expense') && !data.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['categoryId'],
        message: 'Please select a category.',
      });
    }
  });

export function parseOrThrow(schema, payload) {
  const result = schema.safeParse(payload);
  if (!result.success) {
    const err = new Error(result.error.issues[0]?.message || 'Invalid input data.');
    err.statusCode = 400;
    err.details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw err;
  }
  return result.data;
}
