import { HEALTH, type HealthComponentKey } from "@/lib/finance/health-score";
import type { HealthComponentData } from "../schemas/health.schema";

export const COMPONENT_LABEL: Record<HealthComponentKey, string> = {
  savings: "Savings rate",
  emergency: "Emergency fund",
  budgets: "Budgets",
  stability: "Spending stability",
  bills: "Bills on time",
};

const pct = (ratio: number) => `${Math.round(ratio * 100)}%`;

/** One sentence on what the component measured and what full marks take. */
export function describeComponent(c: HealthComponentData): string {
  switch (c.unavailable) {
    case "no-income":
      return "No income recorded yet.";
    case "no-spending":
      return "No spending recorded yet.";
    case "no-budgets":
      return "No budgets set, so this is not counted.";
    case "not-enough-history":
      return `Needs ${HEALTH.stabilityMinMonths} months of history.`;
    case "no-recurring":
      return "No recurring payments, so this is not counted.";
    case null:
      break;
  }
  const measure = c.measure ?? 0;
  switch (c.key) {
    case "savings":
      return `You kept ${pct(measure)} of your income. Keeping ${pct(HEALTH.savingsTarget)} scores full marks.`;
    case "emergency":
      return `Your balance covers ${measure.toFixed(1)} months of spending. ${HEALTH.emergencyMonths} months scores full marks.`;
    case "budgets":
      return `${c.counts?.good} of ${c.counts?.total} budgets are within their limit this month.`;
    case "stability":
      return `Monthly spending varies by about ${pct(measure)} around its average.`;
    case "bills":
      return `${c.counts?.good} of ${c.counts?.total} recurring payments are up to date.`;
  }
}
