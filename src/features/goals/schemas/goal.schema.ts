import { z } from "zod";
import {
  calendarDateSchema,
  moneyInputSchema,
  moneyMinorSchema,
} from "@/schemas/primitives";

export const contributionSchema = z.object({
  id: z.string().min(1),
  amount: moneyMinorSchema,
  date: calendarDateSchema,
});

export const goalSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Name is required").max(40, "Name is too long"),
  targetAmount: moneyMinorSchema,
  /** Optional: a goal without a deadline has progress but no schedule. */
  targetDate: calendarDateSchema.optional(),
  /** Set by the server when the goal is created; the schedule starts here. */
  createdOn: calendarDateSchema,
  contributions: contributionSchema.array(),
});

/** What the client sends to create or edit a goal. */
export const goalInputSchema = goalSchema.pick({
  name: true,
  targetAmount: true,
  targetDate: true,
});

export const contributionInputSchema = contributionSchema.omit({ id: true });

/** An empty date field means "no deadline". */
const optionalDateInput = z
  .literal("")
  .transform(() => undefined)
  .or(calendarDateSchema);

export const goalFormSchema = goalInputSchema.extend({
  targetAmount: moneyInputSchema,
  targetDate: optionalDateInput,
});

export const contributionFormSchema = contributionInputSchema.extend({
  amount: moneyInputSchema,
});

export const goalStatusSchema = z.enum([
  "completed",
  "on-track",
  "behind",
  "overdue",
  "no-deadline",
]);

const money = z.number().int();

export const goalProgressSchema = z.object({
  target: money,
  saved: money,
  remaining: money,
  ratio: z.number().nonnegative(),
  status: goalStatusSchema,
  daysLeft: z.number().int().nullable(),
  monthsLeft: z.number().int().nullable(),
  requiredPerMonth: money.nullable(),
  expectedSaved: money.nullable(),
});

export const goalWithProgressSchema = goalSchema.extend({ progress: goalProgressSchema });

export const goalListSchema = z.object({
  /** The day progress was judged on. */
  today: calendarDateSchema,
  goals: goalWithProgressSchema.array(),
});

export type Goal = z.output<typeof goalSchema>;
export type GoalInput = z.output<typeof goalInputSchema>;
export type ContributionInput = z.output<typeof contributionInputSchema>;
export type GoalFormInput = z.input<typeof goalFormSchema>;
export type GoalFormValues = z.output<typeof goalFormSchema>;
export type ContributionFormInput = z.input<typeof contributionFormSchema>;
export type ContributionFormValues = z.output<typeof contributionFormSchema>;
export type GoalWithProgress = z.output<typeof goalWithProgressSchema>;
export type GoalList = z.output<typeof goalListSchema>;
