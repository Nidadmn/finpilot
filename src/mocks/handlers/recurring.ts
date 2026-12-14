import { http, HttpResponse } from "msw/http";
import { recurringInputSchema } from "@/features/recurring/schemas/recurring.schema";
import { buildRecurringList } from "@/features/recurring/utils/build-recurring-list";
import { recordPayment } from "@/features/recurring/utils/record-payment";
import { recurringIssues } from "@/features/recurring/utils/recurring-rules";
import { DEFAULT_ACCOUNT_ID } from "@/features/transactions/utils/form-mapping";
import { db, demoToday, newId } from "../db";
import { notFound, unprocessable, validateBody } from "./http-helpers";

const validate = (request: Request) =>
  validateBody(
    request,
    recurringInputSchema,
    (input) => recurringIssues(input, { categories: db.categories.all() }),
    "recurring payment",
  );

const missing = () => notFound("Recurring payment not found");

export const recurringHandlers = [
  http.get("*/api/recurring", () =>
    HttpResponse.json(buildRecurringList(db.recurring.all(), demoToday())),
  ),

  http.post("*/api/recurring", async ({ request }) => {
    const result = await validate(request);
    if ("error" in result) return result.error;
    const created = db.recurring.insert({ id: newId("rec"), ...result.input });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put<{ id: string }>("*/api/recurring/:id", async ({ request, params }) => {
    const rule = db.recurring.find(params.id);
    if (!rule) return missing();
    const result = await validate(request);
    if ("error" in result) return result.error;
    // Payments already recorded stay recorded when the schedule is edited.
    const { paidThrough } = rule;
    return HttpResponse.json(
      db.recurring.replace(rule.id, {
        id: rule.id,
        ...result.input,
        ...(paidThrough && { paidThrough }),
      }),
    );
  }),

  http.delete<{ id: string }>("*/api/recurring/:id", ({ params }) => {
    if (!db.recurring.remove(params.id)) return missing();
    return new HttpResponse(null, { status: 204 });
  }),

  /** Records the oldest unpaid occurrence as a transaction dated today. */
  http.post<{ id: string }>("*/api/recurring/:id/pay", ({ params }) => {
    const rule = db.recurring.find(params.id);
    if (!rule) return missing();
    const record = recordPayment(rule, demoToday(), DEFAULT_ACCOUNT_ID);
    if ("issues" in record)
      return unprocessable("Payment can't be recorded", record.issues);

    const transaction = db.transactions.insert({
      id: newId("txn"),
      ...record.transaction,
    });
    const updated = db.recurring.replace(rule.id, {
      ...rule,
      paidThrough: record.occurrence,
    });
    return HttpResponse.json({ recurring: updated, transaction }, { status: 201 });
  }),
];
