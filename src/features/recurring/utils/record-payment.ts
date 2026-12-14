import type { CreateTransactionInput } from "@/features/transactions/schemas/transaction.schema";
import type { ApiIssue } from "@/lib/api/api-error-body";
import type { CalendarDate } from "@/lib/finance/calendar-date";
import { formatCalendarDate } from "@/lib/finance/format";
import type { Recurring } from "../schemas/recurring.schema";
import { nextDue, statusOf } from "./schedule";

export type PaymentRecord = {
  /** The occurrence this payment settles. */
  occurrence: CalendarDate;
  transaction: CreateTransactionInput & { recurringId: string };
};

/**
 * Settles the oldest unpaid occurrence with a transaction dated today (the
 * day the money actually moved). Only overdue or soon-due payments can be
 * recorded, so a click cannot pay months ahead by accident.
 */
export function recordPayment(
  rule: Recurring,
  today: CalendarDate,
  accountId: string,
): PaymentRecord | { issues: ApiIssue[] } {
  const occurrence = nextDue(rule);
  if (occurrence === null) {
    return { issues: [{ path: "", message: "This payment has ended" }] };
  }
  const status = statusOf(rule, today);
  if (status !== "overdue" && status !== "due-soon") {
    return {
      issues: [{ path: "", message: `Not due until ${formatCalendarDate(occurrence)}` }],
    };
  }
  return {
    occurrence,
    transaction: {
      accountId,
      currency: "TRY",
      type: rule.type,
      categoryId: rule.categoryId,
      title: rule.title,
      amount: rule.amount,
      date: today,
      recurringId: rule.id,
    },
  };
}
