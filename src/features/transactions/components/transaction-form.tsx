"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { Button } from "@/components/ui/button";
import type { Category } from "@/features/categories/schemas/category.schema";
import { validationIssues } from "@/lib/api/api-error-body";
import { describeError } from "@/lib/api/describe-error";
import {
  transactionFormSchema,
  type TransactionFormInput,
  type TransactionFormValues,
} from "../schemas/transaction.schema";

const FORM_FIELDS = ["type", "categoryId", "title", "note", "amount", "date"] as const;
type FormField = (typeof FORM_FIELDS)[number];
const isFormField = (path: string): path is FormField =>
  (FORM_FIELDS as readonly string[]).includes(path);

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 aria-[invalid=true]:border-red-500 dark:border-zinc-700 dark:bg-zinc-950";
const labelClass = "mb-1 block text-sm font-medium";

/**
 * Raw strings in (z.input), validated values out (z.output): the amount the
 * user typed as "250,50" reaches onSubmit as 25050 kuruş, the date as a
 * CalendarDate. Server-side rule violations come back onto the right field.
 */
export function TransactionForm({
  categories,
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  categories: readonly Category[];
  defaultValues: TransactionFormInput;
  submitLabel: string;
  onSubmit: (values: TransactionFormValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const id = useId();
  const form = useForm<TransactionFormInput, unknown, TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues,
  });
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;
  const type = useWatch({ control: form.control, name: "type" });
  const options = categories.filter((c) => c.type === type);

  async function submit(values: TransactionFormValues) {
    try {
      await onSubmit(values);
    } catch (error) {
      const issues = validationIssues(error).filter((i) => isFormField(i.path));
      if (issues.length === 0) {
        setError("root", { message: describeError(error) });
        return;
      }
      for (const issue of issues) {
        setError(issue.path as FieldPath<TransactionFormInput>, {
          message: issue.message,
        });
      }
    }
  }

  const field = (name: FormField) => ({
    id: `${id}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });
  const error = (name: FormField) =>
    errors[name] && (
      <p id={`${id}-${name}-error`} className="mt-1 text-xs text-red-600">
        {errors[name]?.message}
      </p>
    );

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <fieldset>
        <legend className={labelClass}>Type</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["EXPENSE", "INCOME"] as const).map((value) => (
            <label
              key={value}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm has-checked:border-emerald-600 has-checked:bg-emerald-50 dark:border-zinc-700 dark:has-checked:bg-emerald-950"
            >
              <input
                type="radio"
                value={value}
                className="accent-emerald-600"
                {...register("type", {
                  onChange: () => {
                    // A category of the other type can never be valid: clear it.
                    const current = categories.find(
                      (c) => c.id === getValues("categoryId"),
                    );
                    if (current && current.type !== value) setValue("categoryId", "");
                  },
                })}
              />
              {value === "EXPENSE" ? "Expense" : "Income"}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${id}-title`} className={labelClass}>
          Title
        </label>
        <input
          type="text"
          className={inputClass}
          {...field("title")}
          {...register("title")}
        />
        {error("title")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-amount`} className={labelClass}>
            Amount (₺)
          </label>
          <input
            type="text"
            inputMode="decimal"
            placeholder="250,50"
            className={inputClass}
            {...field("amount")}
            {...register("amount")}
          />
          {error("amount")}
        </div>
        <div>
          <label htmlFor={`${id}-date`} className={labelClass}>
            Date
          </label>
          <input
            type="date"
            className={inputClass}
            {...field("date")}
            {...register("date")}
          />
          {error("date")}
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-categoryId`} className={labelClass}>
          Category
        </label>
        <select
          className={inputClass}
          {...field("categoryId")}
          {...register("categoryId")}
        >
          <option value="">Select a category</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {error("categoryId")}
      </div>

      <div>
        <label htmlFor={`${id}-note`} className={labelClass}>
          Note <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <textarea
          rows={2}
          className={inputClass}
          {...field("note")}
          {...register("note")}
        />
        {error("note")}
      </div>

      {errors.root && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {errors.root.message}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
