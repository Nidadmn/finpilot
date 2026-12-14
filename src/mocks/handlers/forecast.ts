import { http, HttpResponse } from "msw/http";
import { forecastQuerySchema } from "@/features/forecast/schemas/forecast.schema";
import { scheduleOf, unpaidFrom } from "@/features/recurring/utils/schedule";
import { forecastCashFlow } from "@/lib/finance/forecast";
import { db, demoToday } from "../db";
import { badRequest, searchParams } from "./http-helpers";

export const forecastHandlers = [
  http.get("*/api/forecast", ({ request }) => {
    const query = forecastQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    return HttpResponse.json(
      forecastCashFlow({
        today: demoToday(),
        initialBalance: db.accounts.all().reduce((sum, a) => sum + a.initialBalance, 0),
        transactions: db.transactions.all(),
        recurring: db.recurring.all().map((rule) => ({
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
];
