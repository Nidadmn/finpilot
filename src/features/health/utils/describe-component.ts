import { createI18n, type I18n } from "@/i18n/i18n";
import { HEALTH, type HealthComponentKey } from "@/lib/finance/health-score";
import type { HealthComponentData } from "../schemas/health.schema";

const english = createI18n("en");

/** English labels, kept for callers outside the UI. */
export const COMPONENT_LABEL: Record<HealthComponentKey, string> =
  english.t.health.components;

/** One sentence on what the component measured and what full marks take. */
export function describeComponent(c: HealthComponentData, i18n: I18n = english): string {
  const { t, f } = i18n;
  const text = t.health;
  switch (c.unavailable) {
    case "not-enough-history":
      return text.unavailable["not-enough-history"](HEALTH.stabilityMinMonths);
    case "no-income":
    case "no-spending":
    case "no-budgets":
    case "no-recurring":
      return text.unavailable[c.unavailable];
    case null:
      break;
  }
  const measure = c.measure ?? 0;
  switch (c.key) {
    case "savings":
      return text.describe.savings(f.percent(measure), f.percent(HEALTH.savingsTarget));
    case "emergency":
      return text.describe.emergency(f.decimal(measure, 1), HEALTH.emergencyMonths);
    case "budgets":
      return text.describe.budgets(c.counts?.good ?? 0, c.counts?.total ?? 0);
    case "stability":
      return text.describe.stability(f.percent(measure));
    case "bills":
      return text.describe.bills(c.counts?.good ?? 0, c.counts?.total ?? 0);
  }
}
