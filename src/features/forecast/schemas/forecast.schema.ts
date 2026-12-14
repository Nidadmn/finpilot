import { z } from "zod";
import { calendarDateSchema } from "@/schemas/primitives";

export const FORECAST_HORIZONS = [30, 60, 90] as const;

export const forecastQuerySchema = z.object({
  days: z.coerce
    .number()
    .refine((n) => (FORECAST_HORIZONS as readonly number[]).includes(n), {
      message: "Choose 30, 60 or 90 days",
    })
    .default(90),
});

const money = z.number().int();

const scenarioSchema = z.object({
  endBalance: money,
  lowestBalance: money,
  lowestDate: calendarDateSchema,
  firstNegativeDate: calendarDateSchema.nullable(),
});

export const forecastSchema = z.object({
  startDate: calendarDateSchema,
  startBalance: money,
  horizonDays: z.number().int(),
  points: z
    .object({ date: calendarDateSchema, base: money, conservative: money })
    .array(),
  base: scenarioSchema,
  conservative: scenarioSchema,
  events: z
    .object({
      date: calendarDateSchema,
      title: z.string(),
      amount: money,
      source: z.enum(["recurring", "scheduled"]),
      overdue: z.boolean(),
    })
    .array(),
  assumptions: z.object({
    historyDays: z.number().int(),
    limitedHistory: z.boolean(),
    variableExpensePerDay: z.number(),
    variableIncomePerDay: z.number(),
    conservativeBuffer: z.number(),
    excludedRecurring: z.number().int(),
  }),
});

export type ForecastHorizon = (typeof FORECAST_HORIZONS)[number];
export type ForecastData = z.output<typeof forecastSchema>;
