import { z } from "zod";
import { calendarDateSchema } from "@/schemas/primitives";

const componentKey = z.enum(["savings", "emergency", "budgets", "stability", "bills"]);

export const healthComponentSchema = z.object({
  key: componentKey,
  weight: z.number(),
  score: z.number().nullable(),
  measure: z.number().nullable(),
  unavailable: z
    .enum([
      "no-income",
      "no-spending",
      "no-budgets",
      "not-enough-history",
      "no-recurring",
    ])
    .nullable(),
  effectiveWeight: z.number(),
  points: z.number(),
  counts: z.object({ good: z.number().int(), total: z.number().int() }).optional(),
});

const scored = z.object({
  status: z.literal("scored"),
  score: z.number().int().min(0).max(100),
  band: z.enum(["excellent", "good", "fair", "poor"]),
  biggestGap: componentKey.nullable(),
  monthsOfData: z.number().int(),
  components: healthComponentSchema.array(),
});

const insufficient = z.object({
  status: z.literal("insufficient-data"),
  monthsOfData: z.number().int(),
  monthsNeeded: z.number().int(),
  components: healthComponentSchema.array(),
});

export const healthReportSchema = z.object({
  /** The day the score describes. */
  asOf: calendarDateSchema,
  health: z.discriminatedUnion("status", [scored, insufficient]),
});

export type HealthComponentData = z.output<typeof healthComponentSchema>;
export type HealthReport = z.output<typeof healthReportSchema>;
