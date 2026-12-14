import { describe, expect, it } from "vitest";
import { createTransactionSchema, transactionFormSchema } from "./transaction.schema";

const valid = {
  accountId: "acc_main",
  categoryId: "food",
  title: "Grocery Shopping",
  amount: 125000,
  currency: "TRY",
  type: "EXPENSE",
  date: "2026-11-12",
};

function messages(result: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe("createTransactionSchema", () => {
  it("accepts a valid transaction and keeps amount in kuruş", () => {
    const result = createTransactionSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.data?.amount).toBe(125000);
    expect(result.data?.date).toBe("2026-11-12");
  });

  it("allows the note to be omitted", () => {
    expect(createTransactionSchema.safeParse(valid).data?.note).toBeUndefined();
  });

  it.each([0, -100, 12.5])("rejects amount %s", (amount) => {
    expect(createTransactionSchema.safeParse({ ...valid, amount }).success).toBe(false);
  });

  it.each(["2026-02-29", "2026-13-01", "12.11.2026", ""])("rejects date %j", (date) => {
    const result = createTransactionSchema.safeParse({ ...valid, date });
    expect(result.success).toBe(false);
    expect(messages(result)).toContain("Enter a valid date");
  });

  it.each(["", "   "])("rejects blank title %j", (title) => {
    const result = createTransactionSchema.safeParse({ ...valid, title });
    expect(messages(result)).toContain("Title is required");
  });

  it("rejects an unknown transaction type", () => {
    expect(
      createTransactionSchema.safeParse({ ...valid, type: "TRANSFER" }).success,
    ).toBe(false);
  });

  it("rejects an unsupported currency in v1", () => {
    expect(createTransactionSchema.safeParse({ ...valid, currency: "USD" }).success).toBe(
      false,
    );
  });
});

describe("transactionFormSchema", () => {
  const form = {
    categoryId: "food",
    title: "Coffee",
    amount: "250,50",
    type: "EXPENSE",
    date: "2026-11-12",
  };

  it("converts the typed amount to kuruş", () => {
    expect(transactionFormSchema.safeParse(form).data?.amount).toBe(25050);
  });

  it.each(["0", "0,00", "abc", "", "1.005", "-5"])("rejects amount text %j", (amount) => {
    expect(transactionFormSchema.safeParse({ ...form, amount }).success).toBe(false);
  });

  it("explains why the amount is invalid", () => {
    expect(
      messages(transactionFormSchema.safeParse({ ...form, amount: "abc" })),
    ).toContain("Enter an amount like 250.50");
  });

  it("requires a category", () => {
    const result = transactionFormSchema.safeParse({ ...form, categoryId: "" });
    expect(messages(result)).toContain("Select a category");
  });
});
