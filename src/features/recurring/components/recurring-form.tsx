"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { inputClass, labelClass } from "@/components/ui/field-styles";
import type { Category } from "@/features/categories/schemas/category.schema";
import { applyServerErrors } from "@/lib/forms/server-errors";
import {
  recurringFormSchema,
  type RecurringFormInput,
  type RecurringFormValues,
} from "../schemas/recurring.schema";

const FORM_FIELDS = [
  "type",
  "title",
  "amount",
  "categoryId",
  "frequency",
  "interval",
  "startDate",
  "endDate",
] as const;
type FormField = (typeof FORM_FIELDS)[number];

export function RecurringForm({
  categories,
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  categories: readonly Category[];
  defaultValues: RecurringFormInput;
  submitLabel: string;
  onSubmit: (values: RecurringFormValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const id = useId();
  const form = useForm<RecurringFormInput, unknown, RecurringFormValues>({
    resolver: zodResolver(recurringFormSchema),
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

  async function submit(values: RecurringFormValues) {
    try {
      await onSubmit(values);
    } catch (error) {
      applyServerErrors(error, FORM_FIELDS, setError);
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
          <label htmlFor={`${id}-categoryId`} className={labelClass}>
            Category
          </label>
          <select
            className={inputClass}
            {...field("categoryId")}
            {...register("categoryId")}
          >
            <option value="">Select a category</option>
            {categories
              .filter((c) => c.type === type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
          {error("categoryId")}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-interval`} className={labelClass}>
            Repeats every
          </label>
          <input
            type="number"
            min={1}
            max={52}
            className={inputClass}
            {...field("interval")}
            {...register("interval")}
          />
          {error("interval")}
        </div>
        <div>
          <label htmlFor={`${id}-frequency`} className={labelClass}>
            Unit
          </label>
          <select
            className={inputClass}
            {...field("frequency")}
            {...register("frequency")}
          >
            <option value="WEEKLY">Week(s)</option>
            <option value="MONTHLY">Month(s)</option>
            <option value="YEARLY">Year(s)</option>
          </select>
          {error("frequency")}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-startDate`} className={labelClass}>
            First payment
          </label>
          <input
            type="date"
            className={inputClass}
            {...field("startDate")}
            {...register("startDate")}
          />
          {error("startDate")}
        </div>
        <div>
          <label htmlFor={`${id}-endDate`} className={labelClass}>
            Ends <span className="font-normal text-zinc-500">(optional)</span>
          </label>
          <input
            type="date"
            className={inputClass}
            {...field("endDate")}
            {...register("endDate")}
          />
          {error("endDate")}
        </div>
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
