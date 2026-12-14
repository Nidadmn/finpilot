import { http, HttpResponse } from "msw/http";
import { dashboardQuerySchema } from "@/features/dashboard/schemas/dashboard-summary.schema";
import { buildDashboardSummary } from "@/features/dashboard/utils/build-dashboard-summary";
import { db } from "../db";
import { badRequest, searchParams } from "./http-helpers";

export const dashboardHandlers = [
  http.get("*/api/dashboard/summary", ({ request }) => {
    const query = dashboardQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    const initialBalance = db.accounts
      .all()
      .reduce((sum, a) => sum + a.initialBalance, 0);
    return HttpResponse.json(
      buildDashboardSummary({
        flows: db.transactions.all(),
        initialBalance,
        ...query.data,
      }),
    );
  }),
];
