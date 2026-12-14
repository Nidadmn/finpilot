import { z } from "zod";
import { transactionTypeSchema } from "@/features/transactions/schemas/transaction.schema";

export const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Name is required").max(40, "Name is too long"),
  /** A category belongs to income or expense, never both. */
  type: transactionTypeSchema,
  icon: z.string().min(1),
});

export type Category = z.output<typeof categorySchema>;
