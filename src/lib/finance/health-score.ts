import { monthRange } from "./calendar-date";
import type { Money } from "./money";
import { balanceAsOf, monthlyTrend, type Flow } from "./summary";

export type HealthComponentKey =
  "savings" | "emergency" | "budgets" | "stability" | "bills";

export type Unavailable =
  "no-income" | "no-spending" | "no-budgets" | "not-enough-history" | "no-recurring";

export type HealthComponent = {
  key: HealthComponentKey;
  /** Share of the total when every component counts, in percent. */
  weight: number;
  /** 0-100, or null when this component cannot be judged yet. */
  score: number | null;
  /** The raw measure behind the score (a rate, a number of months...). */
  measure: number | null;
  /** Why the component is left out, when it is. */
  unavailable: Unavailable | null;
  /** Weight after leaving out unavailable components; sums to 100. */
  effectiveWeight: number;
  /** Points this component adds to the total (score x effective weight). */
  points: number;
  /** Extra numbers for the explanation, e.g. budgets within limit / total. */
  counts?: { good: number; total: number };
};

export type HealthBand = "excellent" | "good" | "fair" | "poor";

export type HealthScore =
  | {
      status: "scored";
      score: number;
      band: HealthBand;
      /** The component that costs the most points: where to start improving. */
      biggestGap: HealthComponentKey | null;
      monthsOfData: number;
      components: HealthComponent[];
    }
  | {
      status: "insufficient-data";
      monthsOfData: number;
      monthsNeeded: number;
      components: HealthComponent[];
    };

export const HEALTH = {
  weights: { savings: 30, emergency: 25, budgets: 20, stability: 15, bills: 10 },
  /** Saving this share of income scores full marks. */
  savingsTarget: 0.2,
  /** A balance covering this many months of spending scores full marks. */
  emergencyMonths: 6,
  /** Months the savings and spending averages look back on, the current one included. */
  window: 3,
  /** Months of history the stability measure needs, and looks back on. */
  stabilityMinMonths: 3,
  stabilityWindow: 6,
  /** Spending that varies this much (coefficient of variation) scores zero. */
  stabilityWorst: 0.5,
  /** Without this many months of activity there is no score at all. */
  minMonths: 2,
  /** ...nor when the components that can be judged weigh less than this. */
  minWeight: 50,
} as const;

export function healthBand(score: number): HealthBand {
  return score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "fair" : "poor";
}

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);

type Raw = Pick<HealthComponent, "key" | "score" | "measure" | "unavailable" | "counts">;

function raw(
  key: HealthComponentKey,
  score: number | null,
  measure: number | null,
  unavailable: Unavailable | null,
  counts?: Raw["counts"],
): Raw {
  return { key, score, measure, unavailable, ...(counts && { counts }) };
}

/**
 * A 0-100 summary of financial health for a month, as of its last day.
 * Every component is scored on its own scale and weighted; components that
 * cannot be judged (no budgets yet, too little history) are left out and
 * the rest re-weighted, so missing data never counts as bad data. Below a
 * minimum of history there is no score, only what is missing.
 */
export function calculateHealthScore(input: {
  month: string;
  flows: readonly Flow[];
  initialBalance: Money;
  /** This month's budgets: only whether each is over its limit matters. */
  budgets: readonly { over: boolean }[];
  /** Active recurring payments: whether each is overdue. */
  recurring: readonly { overdue: boolean }[];
}): HealthScore {
  const { month, flows, initialBalance } = input;
  const window = monthlyTrend(flows, month, HEALTH.window);
  const active = window.filter((m) => m.income > 0 || m.expense > 0);
  const monthsOfData = active.length;

  // Savings: aggregate rate over the window, so a big month weighs more.
  const income = active.reduce((sum, m) => sum + m.income, 0);
  const net = active.reduce((sum, m) => sum + m.net, 0);
  const savings =
    income === 0
      ? raw("savings", null, null, "no-income")
      : raw(
          "savings",
          clamp01(net / income / HEALTH.savingsTarget) * 100,
          net / income,
          null,
        );

  // Emergency fund: months of average spending the balance would cover.
  const spending = active.reduce((sum, m) => sum + m.expense, 0);
  const averageSpending = monthsOfData === 0 ? 0 : spending / monthsOfData;
  const balance = balanceAsOf(initialBalance, flows, monthRange(month).end);
  const covered = averageSpending === 0 ? null : Math.max(balance, 0) / averageSpending;
  const emergency =
    covered === null
      ? raw("emergency", null, null, "no-spending")
      : raw("emergency", clamp01(covered / HEALTH.emergencyMonths) * 100, covered, null);

  const within = input.budgets.filter((b) => !b.over).length;
  const budgets =
    input.budgets.length === 0
      ? raw("budgets", null, null, "no-budgets")
      : raw(
          "budgets",
          (within / input.budgets.length) * 100,
          within / input.budgets.length,
          null,
          {
            good: within,
            total: input.budgets.length,
          },
        );

  // Stability: how much monthly spending swings around its mean.
  const history = monthlyTrend(flows, month, HEALTH.stabilityWindow).filter(
    (m) => m.income > 0 || m.expense > 0,
  );
  let stability: Raw;
  if (history.length < HEALTH.stabilityMinMonths) {
    stability = raw("stability", null, null, "not-enough-history");
  } else {
    const mean = history.reduce((s, m) => s + m.expense, 0) / history.length;
    const variance =
      history.reduce((s, m) => s + (m.expense - mean) ** 2, 0) / history.length;
    const cv = mean === 0 ? 0 : Math.sqrt(variance) / mean;
    stability = raw(
      "stability",
      (1 - clamp01(cv / HEALTH.stabilityWorst)) * 100,
      cv,
      null,
    );
  }

  const onTime = input.recurring.filter((r) => !r.overdue).length;
  const bills =
    input.recurring.length === 0
      ? raw("bills", null, null, "no-recurring")
      : raw(
          "bills",
          (onTime / input.recurring.length) * 100,
          onTime / input.recurring.length,
          null,
          {
            good: onTime,
            total: input.recurring.length,
          },
        );

  const parts = [savings, emergency, budgets, stability, bills];
  const availableWeight = parts
    .filter((p) => p.score !== null)
    .reduce((sum, p) => sum + HEALTH.weights[p.key], 0);

  const components: HealthComponent[] = parts.map((p) => {
    const weight = HEALTH.weights[p.key];
    const effectiveWeight =
      p.score === null || availableWeight === 0 ? 0 : (weight / availableWeight) * 100;
    return {
      ...p,
      weight,
      effectiveWeight,
      points: ((p.score ?? 0) * effectiveWeight) / 100,
    };
  });

  if (monthsOfData < HEALTH.minMonths || availableWeight < HEALTH.minWeight) {
    return {
      status: "insufficient-data",
      monthsOfData,
      monthsNeeded: HEALTH.minMonths,
      components,
    };
  }

  const score = Math.round(components.reduce((sum, c) => sum + c.points, 0));
  const lost = components
    .filter((c) => c.score !== null && c.score < 100)
    .map((c) => ({ key: c.key, lost: c.effectiveWeight - c.points }))
    .sort((a, b) => b.lost - a.lost);

  return {
    status: "scored",
    score,
    band: healthBand(score),
    biggestGap: lost[0]?.key ?? null,
    monthsOfData,
    components,
  };
}
