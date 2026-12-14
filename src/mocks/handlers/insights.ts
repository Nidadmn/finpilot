import { http, HttpResponse } from "msw/http";
import { buildBudgetList } from "@/features/budgets/utils/build-budget-list";
import { buildGoalList } from "@/features/goals/utils/build-goal-list";
import { insightQuerySchema } from "@/features/insights/schemas/insight-query.schema";
import { generateInsights } from "@/features/insights/utils/generate-insights";
import { buildRecurringList } from "@/features/recurring/utils/build-recurring-list";
import { db, demoToday } from "../db";
import { badRequest, searchParams } from "./http-helpers";

export const insightHandlers = [
  http.get("*/api/insights", ({ request }) => {
    const query = insightQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    const { month } = query.data;
    const today = demoToday();
    const flows = db.transactions.all();
    return HttpResponse.json({
      month,
      insights: generateInsights({
        month,
        today,
        flows,
        budgets: buildBudgetList(db.budgets.all(), flows, month).budgets,
        goals: buildGoalList(db.goals.all(), today).goals,
        recurring: buildRecurringList(db.recurring.all(), today).items,
      }),
    });
  }),
];
