import { z } from "zod";
import { calendarDateSchema } from "@/schemas/primitives";
import { transactionTypeSchema } from "./transaction.schema";

/**
 * Query string parameters arrive as text, so page and pageSize are coerced.
 * Defaults apply only when the parameter is missing.
 */
export const transactionQuerySchema = z
  .object({
    type: transactionTypeSchema.optional(),
    categoryId: z.string().min(1).optional(),
    startDate: calendarDateSchema.optional(),
    endDate: calendarDateSchema.optional(),
    search: z.string().trim().min(1).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .refine((q) => !q.startDate || !q.endDate || q.startDate <= q.endDate, {
    message: "Start date must not be after end date",
    path: ["endDate"],
  });

export type TransactionQuery = z.output<typeof transactionQuerySchema>;
