import { z } from "zod";

export const accountTypeSchema = z.enum(["CHECKING", "SAVINGS", "CASH"]);

export const accountSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Name is required").max(40, "Name is too long"),
  type: accountTypeSchema,
  currency: z.literal("TRY"),
  /** Integer kuruş. May be zero or negative (overdraft), unlike a transaction amount. */
  initialBalance: z.number().int("Balance must be a whole number of kuruş"),
});

export type Account = z.output<typeof accountSchema>;
