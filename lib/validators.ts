import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128)
});

export const currencySchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(3),
  name: z.string().trim().min(2).max(64),
  symbol: z.string().trim().min(1).max(8),
  decimalPlaces: z.number().int().min(0).max(6),
  isActive: z.boolean().optional()
});

export const updateCurrencySchema = currencySchema.partial().extend({
  code: z.string().trim().toUpperCase().min(3).max(3).optional()
});

export const workspaceSettingsSchema = z.object({
  currencyCode: z.string().trim().toUpperCase().length(3)
});

export const createExpenseSchema = z.object({
  title: z.string().trim().min(1).max(120),
  categoryId: z.string().cuid(),
  amountMinor: z.number().int().positive(),
  expenseDate: z.coerce.date(),
  note: z.string().trim().max(500).optional()
});

export const updateExpenseSchema = createExpenseSchema.partial();

export const budgetQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/)
});

export const updateBudgetSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  budgetMinor: z.number().int().min(0).optional()
});

export const createBorrowSchema = z.object({
  lenderMemberId: z.string().cuid(),
  amountMinor: z.number().int().positive(),
  entryDate: z.coerce.date(),
  note: z.string().trim().max(500).optional()
});

export const updateBorrowSchema = createBorrowSchema.extend({
  isPaid: z.boolean().optional()
}).partial();
