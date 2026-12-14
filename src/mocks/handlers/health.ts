import { http, HttpResponse } from "msw/http";
import { buildBudgetList } from "@/features/budgets/utils/build-budget-list";
import { buildRecurringList } from "@/features/recurring/utils/build-recurring-list";
import { toMonthKey } from "@/lib/finance/calendar-date";
import { calculateHealthScore } from "@/lib/finance/health-score";
import { db, demoToday } from "../db";

/** Health describes the present: this month, as of today. */
export const healthHandlers = [
  http.get("*/api/health", () => {
    const today = demoToday();
    const month = toMonthKey(today);
    const flows = db.transactions.all();
    const budgets = buildBudgetList(db.budgets.all(), flows, month).budgets;
    const recurring = buildRecurringList(db.recurring.all(), today).items;
    return HttpResponse.json({
      asOf: today,
      health: calculateHealthScore({
        month,
        flows,
        initialBalance: db.accounts.all().reduce((sum, a) => sum + a.initialBalance, 0),
        budgets: budgets.map((b) => ({ over: b.usage.status === "over" })),
        recurring: recurring
          .filter((r) => r.status !== "ended")
          .map((r) => ({ overdue: r.status === "overdue" })),
      }),
    });
  }),
];
