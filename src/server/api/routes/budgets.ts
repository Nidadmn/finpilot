import {
  budgetListQuerySchema,
  createBudgetSchema,
} from "@/features/budgets/schemas/budget.schema";
import { budgetIssues } from "@/features/budgets/utils/budget-rules";
import { buildBudgetList } from "@/features/budgets/utils/build-budget-list";
import {
  badRequest,
  json,
  noContent,
  notFound,
  searchParams,
  validateBody,
} from "../responses";
import { route } from "../route";
import type { FinanceStore } from "../store";

const validate = (request: Request, store: FinanceStore, ignoreId?: string) =>
  validateBody(
    request,
    createBudgetSchema,
    async (input) =>
      budgetIssues(input, {
        categories: await store.categories(),
        budgets: await store.budgets.all(),
        ignoreId,
      }),
    "budget",
  );

const missing = () => notFound("Budget not found");

export const budgetRoutes = [
  route("GET", "/api/budgets", async ({ request, store }) => {
    const query = budgetListQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    return json(
      buildBudgetList(
        await store.budgets.all(),
        await store.transactions.all(),
        query.data.month,
      ),
    );
  }),

  route("POST", "/api/budgets", async ({ request, store }) => {
    const result = await validate(request, store);
    if ("error" in result) return result.error;
    const created = await store.budgets.insert({
      id: store.newId("bud"),
      ...result.input,
    });
    return json(created, 201);
  }),

  route("PUT", "/api/budgets/:id", async ({ request, params, store }) => {
    const existing = await store.budgets.find(params.id ?? "");
    if (!existing) return missing();
    const result = await validate(request, store, existing.id);
    if ("error" in result) return result.error;
    return json(
      await store.budgets.replace(existing.id, { id: existing.id, ...result.input }),
    );
  }),

  route("DELETE", "/api/budgets/:id", async ({ params, store }) => {
    if (!(await store.budgets.remove(params.id ?? ""))) return missing();
    return noContent();
  }),
];
