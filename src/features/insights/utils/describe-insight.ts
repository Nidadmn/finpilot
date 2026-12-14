import { monthRange } from "@/lib/finance/calendar-date";
import { formatCalendarDate, formatMoney } from "@/lib/finance/format";
import type { Insight } from "../schemas/insight.schema";

export type InsightText = {
  title: string;
  detail: string;
  /** Where to act on it. */
  link?: { label: string; href: string };
};

const pct = (ratio: number) => `${Math.round(Math.abs(ratio) * 100)}%`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Words for a finding. Kept apart from the rules, which only produce numbers. */
export function describeInsight(
  insight: Insight,
  context: { month: string; categoryName: (id: string) => string },
): InsightText {
  const { month, categoryName } = context;
  const budgets = { label: "Budgets", href: `/budgets?month=${month}` };

  switch (insight.rule) {
    case "budget-over":
      return {
        title: `${categoryName(insight.categoryId)} is over budget`,
        detail: `${formatMoney(insight.spent)} spent of ${formatMoney(insight.limit)}, ${formatMoney(insight.over)} over.`,
        link: budgets,
      };
    case "budget-limit":
      return insight.remaining === 0
        ? {
            title: `${categoryName(insight.categoryId)} budget is used up`,
            detail: `All ${formatMoney(insight.limit)} spent. Anything more goes over.`,
            link: budgets,
          }
        : {
            title: `${categoryName(insight.categoryId)} budget is ${pct(insight.ratio)} used`,
            detail: `${formatMoney(insight.remaining)} left of ${formatMoney(insight.limit)}.`,
            link: budgets,
          };
    case "spending-spike": {
      const { start, end } = monthRange(month);
      return {
        title: `${categoryName(insight.categoryId)} spending is up ${pct(insight.change)}`,
        detail: `${formatMoney(insight.amount)} this month against an average of ${formatMoney(insight.average)} over the previous ${plural(insight.months, "month")}.`,
        link: {
          label: "Transactions",
          href: `/transactions?type=EXPENSE&categoryId=${insight.categoryId}&startDate=${start}&endDate=${end}`,
        },
      };
    }
    case "spending-up":
      return {
        title: `Spending is up ${pct(insight.change)} on last month`,
        detail: `${formatMoney(insight.expense)} against ${formatMoney(insight.previous)}.`,
      };
    case "spending-down":
      return {
        title: `Spending is down ${pct(insight.change)} on last month`,
        detail: `${formatMoney(insight.expense)} against ${formatMoney(insight.previous)}.`,
      };
    case "savings-low":
      return {
        title: `You kept ${pct(insight.rate)} of your income`,
        detail:
          insight.net < 0
            ? `You spent ${formatMoney(-insight.net)} more than you earned.`
            : `Keeping at least 10% builds a cushion over time.`,
      };
    case "savings-healthy":
      return {
        title: `You kept ${pct(insight.rate)} of your income`,
        detail: `${formatMoney(insight.net)} more came in than went out.`,
      };
    case "goal-behind":
      return {
        title: `${insight.name} is behind schedule`,
        detail: `${formatMoney(insight.shortfall)} short of a steady pace. Save ${formatMoney(insight.requiredPerMonth)} a month to finish on time.`,
        link: { label: "Goals", href: "/goals" },
      };
    case "goal-overdue":
      return {
        title: `${insight.name} is past its target date`,
        detail: `${formatMoney(insight.remaining)} still to save. Set a new date to get a plan.`,
        link: { label: "Goals", href: "/goals" },
      };
    case "payment-overdue":
      return {
        title: `${insight.title} is overdue`,
        detail: `${formatMoney(insight.amount)} was due ${formatCalendarDate(insight.dueDate)}.`,
        link: { label: "Recurring", href: "/recurring" },
      };
    case "payment-due-soon":
      return {
        title: `${insight.title} is due ${insight.days === 0 ? "today" : `in ${plural(insight.days, "day")}`}`,
        detail: `${formatMoney(insight.amount)} on ${formatCalendarDate(insight.dueDate)}.`,
        link: { label: "Recurring", href: "/recurring" },
      };
    case "no-activity":
      return {
        title: "No transactions this month",
        detail: "Insights appear once there is something to look at.",
        link: { label: "Transactions", href: "/transactions" },
      };
  }
}
