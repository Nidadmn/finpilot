import { z } from "zod";
import { monthKeySchema } from "@/schemas/primitives";

const kurus = z.number().int();
const totalsSchema = z.object({ income: kurus, expense: kurus, net: kurus });

export const dashboardQuerySchema = z.object({
  month: monthKeySchema,
  months: z.coerce.number().int().min(1).max(24).default(6),
});

export const dashboardSummarySchema = z.object({
  month: monthKeySchema,
  /** Account balance at the end of the month (or today, for the current month's data so far). */
  balance: kurus,
  totals: totalsSchema,
  previousTotals: totalsSchema,
  trend: z.array(totalsSchema.extend({ month: monthKeySchema })),
  expenseByCategory: z.array(
    z.object({ categoryId: z.string(), amount: kurus, share: z.number().min(0).max(1) }),
  ),
});

/** What a caller sends: months is optional (the API defaults it). */
export type DashboardQuery = { month: string; months?: number };
export type DashboardSummary = z.output<typeof dashboardSummarySchema>;
