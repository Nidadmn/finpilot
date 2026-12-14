import { z } from "zod";
import { calendarDateSchema } from "@/schemas/primitives";

const money = z.number().int();
const base = { id: z.string() };

/**
 * Structured findings, not sentences: each carries the numbers behind it,
 * so rules are tested on values and the wording can change on its own.
 */
export const insightSchema = z.discriminatedUnion("rule", [
  z.object({
    ...base,
    rule: z.literal("budget-over"),
    severity: z.literal("critical"),
    categoryId: z.string(),
    spent: money,
    limit: money,
    over: money,
  }),
  z.object({
    ...base,
    rule: z.literal("budget-limit"),
    severity: z.literal("warning"),
    categoryId: z.string(),
    spent: money,
    limit: money,
    remaining: money,
    ratio: z.number(),
  }),
  z.object({
    ...base,
    rule: z.literal("spending-spike"),
    severity: z.literal("warning"),
    categoryId: z.string(),
    amount: money,
    average: money,
    change: z.number(),
    months: z.number().int(),
  }),
  z.object({
    ...base,
    rule: z.literal("spending-up"),
    severity: z.literal("warning"),
    expense: money,
    previous: money,
    change: z.number(),
  }),
  z.object({
    ...base,
    rule: z.literal("spending-down"),
    severity: z.literal("positive"),
    expense: money,
    previous: money,
    change: z.number(),
  }),
  z.object({
    ...base,
    rule: z.literal("savings-low"),
    severity: z.literal("warning"),
    rate: z.number(),
    net: money,
  }),
  z.object({
    ...base,
    rule: z.literal("savings-healthy"),
    severity: z.literal("positive"),
    rate: z.number(),
    net: money,
  }),
  z.object({
    ...base,
    rule: z.literal("goal-behind"),
    severity: z.literal("warning"),
    goalId: z.string(),
    name: z.string(),
    shortfall: money,
    requiredPerMonth: money,
  }),
  z.object({
    ...base,
    rule: z.literal("goal-overdue"),
    severity: z.literal("critical"),
    goalId: z.string(),
    name: z.string(),
    remaining: money,
  }),
  z.object({
    ...base,
    rule: z.literal("payment-overdue"),
    severity: z.literal("critical"),
    recurringId: z.string(),
    title: z.string(),
    amount: money,
    dueDate: calendarDateSchema,
  }),
  z.object({
    ...base,
    rule: z.literal("payment-due-soon"),
    severity: z.literal("info"),
    recurringId: z.string(),
    title: z.string(),
    amount: money,
    dueDate: calendarDateSchema,
    days: z.number().int(),
  }),
  z.object({
    ...base,
    rule: z.literal("no-activity"),
    severity: z.literal("info"),
  }),
]);

export const insightListSchema = z.object({
  month: z.string(),
  insights: insightSchema.array(),
});

export type Insight = z.output<typeof insightSchema>;
export type InsightRule = Insight["rule"];
export type InsightSeverity = Insight["severity"];
export type InsightList = z.output<typeof insightListSchema>;
