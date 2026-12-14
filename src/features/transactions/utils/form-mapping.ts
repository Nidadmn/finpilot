import { formatMoneyInput } from "@/lib/finance/format";
import type {
  CreateTransactionInput,
  Transaction,
  TransactionFormInput,
  TransactionFormValues,
} from "../schemas/transaction.schema";

/** The app has one account in v1; the form never asks for it. */
export const DEFAULT_ACCOUNT_ID = "acc_main";

/** Validated form values -> API body. The app supplies account and currency. */
export function toCreateInput(
  values: TransactionFormValues,
  accountId: string = DEFAULT_ACCOUNT_ID,
): CreateTransactionInput {
  return {
    accountId,
    currency: "TRY",
    type: values.type,
    categoryId: values.categoryId,
    title: values.title,
    // An emptied note field means "no note", not an empty one.
    note: values.note ? values.note : undefined,
    amount: values.amount,
    date: values.date,
  };
}

/** Stored transaction -> raw form fields, so editing shows "1250.00", not 125000. */
export function toFormInput(transaction: Transaction): TransactionFormInput {
  return {
    type: transaction.type,
    categoryId: transaction.categoryId,
    title: transaction.title,
    note: transaction.note ?? "",
    amount: formatMoneyInput(transaction.amount),
    date: transaction.date,
  };
}
