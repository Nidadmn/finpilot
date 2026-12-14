import { describe, expect, it } from "vitest";
import { seedTransactions } from "@/mocks/data/seed";
import { transactionFormSchema } from "../schemas/transaction.schema";
import { toCreateInput, toFormInput } from "./form-mapping";

const formValues = transactionFormSchema.parse({
  type: "EXPENSE",
  categoryId: "food",
  title: "Coffee",
  note: "",
  amount: "42,50",
  date: "2026-11-12",
});

describe("toCreateInput", () => {
  it("adds account and currency and keeps the amount in kuruş", () => {
    expect(toCreateInput(formValues)).toEqual({
      accountId: "acc_main",
      currency: "TRY",
      type: "EXPENSE",
      categoryId: "food",
      title: "Coffee",
      note: undefined,
      amount: 4250,
      date: "2026-11-12",
    });
  });

  it("keeps a real note", () => {
    expect(toCreateInput({ ...formValues, note: "Oat milk" }).note).toBe("Oat milk");
  });
});

describe("toFormInput", () => {
  it("round-trips a stored transaction through the form schema unchanged", () => {
    const stored = { ...seedTransactions[2]!, note: "Weekly shop" };
    const input = toFormInput(stored);
    expect(input.amount).toBe("1850.50");

    const { id, ...rest } = stored;
    expect(id).toBe("txn_003");
    expect(toCreateInput(transactionFormSchema.parse(input))).toEqual(rest);
  });
});
