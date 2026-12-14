"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  errorClass,
  formAlertClass,
  inputClass,
  labelClass,
} from "@/components/ui/field-styles";
import { useI18n } from "@/i18n/i18n-provider";
import type { Category } from "@/features/categories/schemas/category.schema";
import { applyServerErrors } from "@/lib/forms/server-errors";
import {
  budgetFormSchema,
  type BudgetFormInput,
  type BudgetFormValues,
} from "../schemas/budget.schema";

const FORM_FIELDS = ["categoryId", "monthlyLimit"] as const;
type FormField = (typeof FORM_FIELDS)[number];

/** Categories are the ones the caller allows: expense, and without a budget yet. */
export function BudgetForm({
  categories,
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  categories: readonly Category[];
  defaultValues: BudgetFormInput;
  submitLabel: string;
  onSubmit: (values: BudgetFormValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const { t, tm } = useI18n();
  const id = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormInput, unknown, BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues,
  });

  async function submit(values: BudgetFormValues) {
    try {
      await onSubmit(values);
    } catch (error) {
      applyServerErrors(error, FORM_FIELDS, setError, t.errors);
    }
  }

  const field = (name: FormField) => ({
    id: `${id}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });
  const error = (name: FormField) =>
    errors[name] && (
      <p id={`${id}-${name}-error`} className={errorClass}>
        {tm(errors[name]?.message ?? "")}
      </p>
    );

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <div>
        <label htmlFor={`${id}-categoryId`} className={labelClass}>
          {t.budgets.category}
        </label>
        <select
          className={inputClass}
          {...field("categoryId")}
          {...register("categoryId")}
        >
          <option value="">{t.common.selectCategory}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {error("categoryId")}
      </div>

      <div>
        <label htmlFor={`${id}-monthlyLimit`} className={labelClass}>
          {t.budgets.monthlyLimit}
        </label>
        <input
          type="text"
          inputMode="decimal"
          placeholder="3000"
          className={inputClass}
          {...field("monthlyLimit")}
          {...register("monthlyLimit")}
        />
        {error("monthlyLimit")}
      </div>

      {errors.root && (
        <p role="alert" className={formAlertClass}>
          {errors.root.message}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? t.common.saving : submitLabel}
        </Button>
      </div>
    </form>
  );
}
