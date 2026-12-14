import { z } from "zod";
import { moneyInputSchema, moneyMinorSchema, monthKeySchema } from "@/schemas/primitives";

/** A monthly spending limit for one expense category. Repeats every month. */
export const budgetSchema = z.object({
  id: z.string().min(1),
  categoryId: z.string().min(1, "Select a category"),
  monthlyLimit: moneyMinorSchema,
});

export const createBudgetSchema = budgetSchema.omit({ id: true });

/** The form collects the limit as typed text ("3000" or "2500,50"). */
export const budgetFormSchema = createBudgetSchema.extend({
  monthlyLimit: moneyInputSchema,
});

export const budgetStatusSchema = z.enum(["ok", "warning", "reached", "over"]);

export const budgetUsageSchema = z.object({
  limit: z.number().int(),
  spent: z.number().int(),
  remaining: z.number().int(),
  ratio: z.number().nonnegative(),
  status: budgetStatusSchema,
});

export const budgetWithUsageSchema = budgetSchema.extend({ usage: budgetUsageSchema });

export const budgetListQuerySchema = z.object({ month: monthKeySchema });

export const budgetListSchema = z.object({
  month: z.string(),
  budgets: budgetWithUsageSchema.array(),
  /** Sum over every budget; spending in categories without a budget is not counted. */
  total: z.object({ limit: z.number().int(), spent: z.number().int() }),
});

export type Budget = z.output<typeof budgetSchema>;
export type CreateBudgetInput = z.output<typeof createBudgetSchema>;
export type BudgetFormInput = z.input<typeof budgetFormSchema>;
export type BudgetFormValues = z.output<typeof budgetFormSchema>;
export type BudgetWithUsage = z.output<typeof budgetWithUsageSchema>;
export type BudgetList = z.output<typeof budgetListSchema>;
