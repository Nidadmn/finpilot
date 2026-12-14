import { createI18n, type I18n } from "@/i18n/i18n";
import { monthRange } from "@/lib/finance/calendar-date";
import type { Insight } from "../schemas/insight.schema";

export type InsightText = {
  title: string;
  detail: string;
  /** Where to act on it, as an app path without the language prefix. */
  link?: { label: string; href: string };
};

const english = createI18n("en");

/** Words for a finding. Kept apart from the rules, which only produce numbers. */
export function describeInsight(
  insight: Insight,
  context: { month: string; categoryName: (id: string) => string; i18n?: I18n },
): InsightText {
  const { month, categoryName } = context;
  const { t, f } = context.i18n ?? english;
  const text = t.insights;
  const pct = (ratio: number) => f.percent(Math.abs(ratio));
  const budgets = { label: text.links.budgets, href: `/budgets?month=${month}` };

  switch (insight.rule) {
    case "budget-over":
      return {
        title: text.budgetOver.title(categoryName(insight.categoryId)),
        detail: text.budgetOver.detail(
          f.money(insight.spent),
          f.money(insight.limit),
          f.money(insight.over),
        ),
        link: budgets,
      };
    case "budget-limit":
      return insight.remaining === 0
        ? {
            title: text.budgetUsedUp.title(categoryName(insight.categoryId)),
            detail: text.budgetUsedUp.detail(f.money(insight.limit)),
            link: budgets,
          }
        : {
            title: text.budgetLimit.title(
              categoryName(insight.categoryId),
              pct(insight.ratio),
            ),
            detail: text.budgetLimit.detail(
              f.money(insight.remaining),
              f.money(insight.limit),
            ),
            link: budgets,
          };
    case "spending-spike": {
      const { start, end } = monthRange(month);
      return {
        title: text.spendingSpike.title(
          categoryName(insight.categoryId),
          pct(insight.change),
        ),
        detail: text.spendingSpike.detail(
          f.money(insight.amount),
          f.money(insight.average),
          insight.months,
        ),
        link: {
          label: text.links.transactions,
          href: `/transactions?type=EXPENSE&categoryId=${insight.categoryId}&startDate=${start}&endDate=${end}`,
        },
      };
    }
    case "spending-up":
      return {
        title: text.spendingUp(pct(insight.change)),
        detail: text.against(f.money(insight.expense), f.money(insight.previous)),
      };
    case "spending-down":
      return {
        title: text.spendingDown(pct(insight.change)),
        detail: text.against(f.money(insight.expense), f.money(insight.previous)),
      };
    case "savings-low":
      return {
        title: text.kept(pct(insight.rate)),
        detail: insight.net < 0 ? text.overspent(f.money(-insight.net)) : text.cushion,
      };
    case "savings-healthy":
      return {
        title: text.kept(pct(insight.rate)),
        detail: text.surplus(f.money(insight.net)),
      };
    case "goal-behind":
      return {
        title: text.goalBehind.title(insight.name),
        detail: text.goalBehind.detail(
          f.money(insight.shortfall),
          f.money(insight.requiredPerMonth),
        ),
        link: { label: text.links.goals, href: "/goals" },
      };
    case "goal-overdue":
      return {
        title: text.goalOverdue.title(insight.name),
        detail: text.goalOverdue.detail(f.money(insight.remaining)),
        link: { label: text.links.goals, href: "/goals" },
      };
    case "payment-overdue":
      return {
        title: text.paymentOverdue.title(insight.title),
        detail: text.paymentOverdue.detail(
          f.money(insight.amount),
          f.date(insight.dueDate),
        ),
        link: { label: text.links.recurring, href: "/recurring" },
      };
    case "payment-due-soon":
      return {
        title: text.paymentDueSoon.title(insight.title, insight.days),
        detail: text.paymentDueSoon.detail(
          f.money(insight.amount),
          f.date(insight.dueDate),
        ),
        link: { label: text.links.recurring, href: "/recurring" },
      };
    case "no-activity":
      return {
        title: text.noActivity.title,
        detail: text.noActivity.detail,
        link: { label: text.links.transactions, href: "/transactions" },
      };
  }
}
