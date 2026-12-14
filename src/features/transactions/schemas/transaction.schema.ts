import { z } from "zod";
import {
  calendarDateSchema,
  moneyInputSchema,
  moneyMinorSchema,
} from "@/schemas/primitives";

export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);

export const transactionSchema = z.object({
  id: z.string().min(1),
  accountId: z.string().min(1),
  categoryId: z.string().min(1, "Select a category"),
  title: z.string().trim().min(1, "Title is required").max(80, "Title is too long"),
  note: z.string().trim().max(200, "Note is too long").optional(),
  amount: moneyMinorSchema,
  currency: z.literal("TRY"),
  type: transactionTypeSchema,
  date: calendarDateSchema,
  /**
   * Set when the transaction was recorded from a recurring payment. Forecasts
   * use it to avoid counting the same salary or rent twice.
   */
  recurringId: z.string().min(1).optional(),
});

/**
 * What the API accepts when creating a transaction. The server assigns the
 * id; only recording a recurring payment links one to its schedule.
 */
export const createTransactionSchema = transactionSchema.omit({
  id: true,
  recurringId: true,
});

/** A batch from a CSV import. */
export const transactionImportSchema = z.object({
  transactions: createTransactionSchema.array().min(1).max(1000),
});

/** What the form collects. The app supplies accountId and currency itself. */
export const transactionFormSchema = createTransactionSchema
  .omit({ accountId: true, currency: true })
  .extend({ amount: moneyInputSchema });

export type TransactionType = z.output<typeof transactionTypeSchema>;
export type Transaction = z.output<typeof transactionSchema>;
export type CreateTransactionInput = z.output<typeof createTransactionSchema>;
/** Raw strings as typed into the form (React Hook Form field values). */
export type TransactionFormInput = z.input<typeof transactionFormSchema>;
/** Validated form data, amount already converted to kuruş. */
export type TransactionFormValues = z.output<typeof transactionFormSchema>;
