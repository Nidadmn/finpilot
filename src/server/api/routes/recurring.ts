import { recurringInputSchema } from "@/features/recurring/schemas/recurring.schema";
import { buildRecurringList } from "@/features/recurring/utils/build-recurring-list";
import { recordPayment } from "@/features/recurring/utils/record-payment";
import { recurringIssues } from "@/features/recurring/utils/recurring-rules";
import { DEFAULT_ACCOUNT_ID } from "@/features/transactions/utils/form-mapping";
import { json, noContent, notFound, unprocessable, validateBody } from "../responses";
import { route } from "../route";
import type { FinanceStore } from "../store";

const validate = (request: Request, store: FinanceStore) =>
  validateBody(
    request,
    recurringInputSchema,
    async (input) => recurringIssues(input, { categories: await store.categories() }),
    "recurring payment",
  );

const missing = () => notFound("Recurring payment not found");

export const recurringRoutes = [
  route("GET", "/api/recurring", async ({ store }) =>
    json(buildRecurringList(await store.recurring.all(), store.today())),
  ),

  route("POST", "/api/recurring", async ({ request, store }) => {
    const result = await validate(request, store);
    if ("error" in result) return result.error;
    const created = await store.recurring.insert({
      id: store.newId("rec"),
      ...result.input,
    });
    return json(created, 201);
  }),

  route("PUT", "/api/recurring/:id", async ({ request, params, store }) => {
    const rule = await store.recurring.find(params.id ?? "");
    if (!rule) return missing();
    const result = await validate(request, store);
    if ("error" in result) return result.error;
    // Payments already recorded stay recorded when the schedule is edited.
    const { paidThrough } = rule;
    return json(
      await store.recurring.replace(rule.id, {
        id: rule.id,
        ...result.input,
        ...(paidThrough && { paidThrough }),
      }),
    );
  }),

  route("DELETE", "/api/recurring/:id", async ({ params, store }) => {
    if (!(await store.recurring.remove(params.id ?? ""))) return missing();
    return noContent();
  }),

  /** Records the oldest unpaid occurrence as a transaction dated today. */
  route("POST", "/api/recurring/:id/pay", async ({ params, store }) => {
    const rule = await store.recurring.find(params.id ?? "");
    if (!rule) return missing();
    const record = recordPayment(rule, store.today(), DEFAULT_ACCOUNT_ID);
    if ("issues" in record)
      return unprocessable("Payment can't be recorded", record.issues);

    // The transaction and the schedule's progress are saved together or not at all.
    const result = await store.atomic(async (tx) => {
      const transaction = await tx.transactions.insert({
        id: tx.newId("txn"),
        ...record.transaction,
      });
      const recurring = await tx.recurring.replace(rule.id, {
        ...rule,
        paidThrough: record.occurrence,
      });
      return { recurring, transaction };
    });
    return json(result, 201);
  }),
];
