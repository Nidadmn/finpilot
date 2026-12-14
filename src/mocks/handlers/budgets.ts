import { http, HttpResponse } from "msw/http";
import {
  budgetListQuerySchema,
  createBudgetSchema,
} from "@/features/budgets/schemas/budget.schema";
import { budgetIssues } from "@/features/budgets/utils/budget-rules";
import { buildBudgetList } from "@/features/budgets/utils/build-budget-list";
import { db, newId } from "../db";
import { badRequest, notFound, searchParams, validateBody } from "./http-helpers";

const validate = (request: Request, ignoreId?: string) =>
  validateBody(
    request,
    createBudgetSchema,
    (input) =>
      budgetIssues(input, {
        categories: db.categories.all(),
        budgets: db.budgets.all(),
        ignoreId,
      }),
    "budget",
  );

const missing = () => notFound("Budget not found");

export const budgetHandlers = [
  http.get("*/api/budgets", ({ request }) => {
    const query = budgetListQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    return HttpResponse.json(
      buildBudgetList(db.budgets.all(), db.transactions.all(), query.data.month),
    );
  }),

  http.post("*/api/budgets", async ({ request }) => {
    const result = await validate(request);
    if ("error" in result) return result.error;
    const created = db.budgets.insert({ id: newId("bud"), ...result.input });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put<{ id: string }>("*/api/budgets/:id", async ({ request, params }) => {
    if (!db.budgets.find(params.id)) return missing();
    const result = await validate(request, params.id);
    if ("error" in result) return result.error;
    return HttpResponse.json(
      db.budgets.replace(params.id, { id: params.id, ...result.input }),
    );
  }),

  http.delete<{ id: string }>("*/api/budgets/:id", ({ params }) => {
    if (!db.budgets.remove(params.id)) return missing();
    return new HttpResponse(null, { status: 204 });
  }),
];
