import type { StatusTone } from "@/components/ui/status";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { BudgetWithUsage } from "../schemas/budget.schema";

type Status = BudgetWithUsage["usage"]["status"];

/** Tone per state; the words come from the dictionary (budgets.status). */
export const budgetTone: Record<Status, StatusTone> = {
  ok: "good",
  warning: "warning",
  reached: "serious",
  over: "critical",
};

export type BudgetStatusKey = keyof Dictionary["budgets"]["status"];
