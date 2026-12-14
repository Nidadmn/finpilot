import { buildBudgetList } from "@/features/budgets/utils/build-budget-list";
import { dashboardQuerySchema } from "@/features/dashboard/schemas/dashboard-summary.schema";
import { buildDashboardSummary } from "@/features/dashboard/utils/build-dashboard-summary";
import { forecastQuerySchema } from "@/features/forecast/schemas/forecast.schema";
import { buildGoalList } from "@/features/goals/utils/build-goal-list";
import { insightQuerySchema } from "@/features/insights/schemas/insight-query.schema";
import { generateInsights } from "@/features/insights/utils/generate-insights";
import { buildRecurringList } from "@/features/recurring/utils/build-recurring-list";
import { scheduleOf, unpaidFrom } from "@/features/recurring/utils/schedule";
import { toMonthKey } from "@/lib/finance/calendar-date";
import { forecastCashFlow } from "@/lib/finance/forecast";
import { calculateHealthScore } from "@/lib/finance/health-score";
import { badRequest, json, searchParams } from "../responses";
import { route } from "../route";
import type { FinanceStore } from "../store";

const initialBalance = async (store: FinanceStore) =>
  (await store.accounts()).reduce((sum, a) => sum + a.initialBalance, 0);

/** Read-only views computed from the stored records by tested pure functions. */
export const reportRoutes = [
  route("GET", "/api/categories", async ({ store }) => json(await store.categories())),

  route("GET", "/api/dashboard/summary", async ({ request, store }) => {
    const query = dashboardQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    return json(
      buildDashboardSummary({
        flows: await store.transactions.all(),
        initialBalance: await initialBalance(store),
        ...query.data,
      }),
    );
  }),

  route("GET", "/api/forecast", async ({ request, store }) => {
    const query = forecastQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    return json(
      forecastCashFlow({
        today: store.today(),
        initialBalance: await initialBalance(store),
        transactions: await store.transactions.all(),
        recurring: (await store.recurring.all()).map((rule) => ({
          id: rule.id,
          title: rule.title,
          type: rule.type,
          amount: rule.amount,
          schedule: scheduleOf(rule),
          unpaidFrom: unpaidFrom(rule),
        })),
        horizonDays: query.data.days,
      }),
    );
  }),

  /** Health describes the present: this month, as of today. */
  route("GET", "/api/health", async ({ store }) => {
    const today = store.today();
    const month = toMonthKey(today);
    const flows = await store.transactions.all();
    const budgets = buildBudgetList(await store.budgets.all(), flows, month).budgets;
    const recurring = buildRecurringList(await store.recurring.all(), today).items;
    return json({
      asOf: today,
      health: calculateHealthScore({
        month,
        flows,
        initialBalance: await initialBalance(store),
        budgets: budgets.map((b) => ({ over: b.usage.status === "over" })),
        recurring: recurring
          .filter((r) => r.status !== "ended")
          .map((r) => ({ overdue: r.status === "overdue" })),
      }),
    });
  }),

  route("GET", "/api/insights", async ({ request, store }) => {
    const query = insightQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    const { month } = query.data;
    const today = store.today();
    const flows = await store.transactions.all();
    return json({
      month,
      insights: generateInsights({
        month,
        today,
        flows,
        budgets: buildBudgetList(await store.budgets.all(), flows, month).budgets,
        goals: buildGoalList(await store.goals.all(), today).goals,
        recurring: buildRecurringList(await store.recurring.all(), today).items,
      }),
    });
  }),
];
