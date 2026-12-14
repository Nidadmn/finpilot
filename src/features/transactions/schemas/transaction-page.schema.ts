import { z } from "zod";
import { transactionSchema } from "./transaction.schema";

/** One page of transactions, as returned by GET /api/transactions. */
export const transactionPageSchema = z.object({
  data: transactionSchema.array(),
  meta: z.object({
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
    total: z.number().int().min(0),
  }),
});

export type TransactionPage = z.output<typeof transactionPageSchema>;
