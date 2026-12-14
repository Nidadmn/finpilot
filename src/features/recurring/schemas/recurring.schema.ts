import { z } from "zod";
import { transactionTypeSchema } from "@/features/transactions/schemas/transaction.schema";
import {
  calendarDateSchema,
  moneyInputSchema,
  moneyMinorSchema,
  optionalDateInputSchema,
} from "@/schemas/primitives";

export const frequencySchema = z.enum(["WEEKLY", "MONTHLY", "YEARLY"]);

const intervalSchema = z
  .number()
  .int("Enter a whole number")
  .min(1, "Enter at least 1")
  .max(52, "Enter 52 or less");

/** A payment that repeats: rent, salary, subscriptions. */
export const recurringSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, "Title is required").max(80, "Title is too long"),
  type: transactionTypeSchema,
  categoryId: z.string().min(1, "Select a category"),
  amount: moneyMinorSchema,
  frequency: frequencySchema,
  interval: intervalSchema,
  startDate: calendarDateSchema,
  endDate: calendarDateSchema.optional(),
  /** The last occurrence recorded as a transaction; the next one is due after it. */
  paidThrough: calendarDateSchema.optional(),
});

/** What the client sends. Payment progress is only changed by recording one. */
export const recurringInputSchema = recurringSchema.omit({ id: true, paidThrough: true });

export const recurringFormSchema = recurringInputSchema.extend({
  amount: moneyInputSchema,
  interval: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number")
    .transform(Number)
    .pipe(intervalSchema),
  /** Empty means "repeats until deleted". */
  endDate: optionalDateInputSchema,
});

export const dueStatusSchema = z.enum(["overdue", "due-soon", "scheduled", "ended"]);

export const recurringItemSchema = recurringSchema.extend({
  /** Next unpaid occurrence, or null when the schedule has ended. */
  nextDue: calendarDateSchema.nullable(),
  status: dueStatusSchema,
});

export const recurringListSchema = z.object({
  today: calendarDateSchema,
  items: recurringItemSchema.array(),
  /** Every unpaid occurrence up to `through` (overdue ones included). */
  upcoming: z.object({
    through: calendarDateSchema,
    income: z.number().int(),
    expense: z.number().int(),
  }),
});

export type Frequency = z.output<typeof frequencySchema>;
export type Recurring = z.output<typeof recurringSchema>;
export type RecurringInput = z.output<typeof recurringInputSchema>;
export type RecurringFormInput = z.input<typeof recurringFormSchema>;
export type RecurringFormValues = z.output<typeof recurringFormSchema>;
export type RecurringItem = z.output<typeof recurringItemSchema>;
export type RecurringList = z.output<typeof recurringListSchema>;
