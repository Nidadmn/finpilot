import type { StatusTone } from "@/components/ui/status";
import type { BudgetWithUsage } from "../schemas/budget.schema";

type Status = BudgetWithUsage["usage"]["status"];

export const budgetStatus: Record<Status, { tone: StatusTone; label: string }> = {
  ok: { tone: "good", label: "On track" },
  warning: { tone: "warning", label: "Near limit" },
  reached: { tone: "serious", label: "Limit reached" },
  over: { tone: "critical", label: "Over budget" },
};
