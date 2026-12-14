import { http, HttpResponse } from "msw/http";
import { dashboardQuerySchema } from "@/features/dashboard/schemas/dashboard-summary.schema";
import { buildDashboardSummary } from "@/features/dashboard/utils/build-dashboard-summary";
import { errorBody } from "@/lib/api/api-error-body";
import { db } from "../db";

export const dashboardHandlers = [
  http.get("*/api/dashboard/summary", ({ request }) => {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = dashboardQuerySchema.safeParse(params);
    if (!query.success) {
      return HttpResponse.json(
        errorBody(
          "Invalid query",
          query.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        ),
        { status: 400 },
      );
    }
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
