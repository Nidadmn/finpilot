import { http, HttpResponse } from "msw/http";
import { transactionQuerySchema } from "@/features/transactions/schemas/transaction-query.schema";
import { queryTransactions } from "@/features/transactions/utils/query-transactions";
import { seedTransactions } from "../data/seed";

/**
 * A thin shell: validate the query string, delegate to the tested pure function.
 * No filtering or paging logic lives here.
 */
export const transactionHandlers = [
  http.get("*/api/transactions", ({ request }) => {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = transactionQuerySchema.safeParse(params);

    if (!query.success) {
      return HttpResponse.json(
        {
          error: "Invalid query",
          issues: query.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    return HttpResponse.json(queryTransactions(seedTransactions, query.data));
  }),
];
