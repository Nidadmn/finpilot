import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { seedRecurring } from "@/mocks/data/seed";
import { recordPayment } from "./record-payment";

const rule = (id: string) => seedRecurring.find((r) => r.id === id)!;
const today = d("2026-11-14");

describe("recordPayment", () => {
  it("settles the oldest overdue occurrence with a transaction dated today", () => {
    expect(recordPayment(rule("rec_metro"), today, "acc_main")).toEqual({
      occurrence: "2026-11-02",
      transaction: {
        accountId: "acc_main",
        currency: "TRY",
        type: "EXPENSE",
        categoryId: "transport",
        title: "Metro card top-up",
        amount: 25000,
        date: "2026-11-14",
        recurringId: "rec_metro",
      },
    });
  });

  it("allows paying up to a week early", () => {
    expect(recordPayment(rule("rec_hosting"), today, "acc_main")).toMatchObject({
      occurrence: "2026-11-20",
    });
  });

  it("refuses a payment that is not due yet", () => {
    expect(recordPayment(rule("rec_rent"), today, "acc_main")).toEqual({
      issues: [{ path: "", message: "Not due until 2 Dec 2026" }],
    });
  });

  it("refuses a payment that has ended", () => {
    expect(recordPayment(rule("rec_course"), today, "acc_main")).toEqual({
      issues: [{ path: "", message: "This payment has ended" }],
    });
  });
});
