"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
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
  const { t, tm } = useI18n();
  const text = t.recurring;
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
      <fieldset>
        <legend className={labelClass}>{text.type}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["EXPENSE", "INCOME"] as const).map((value) => (
            <label
              key={value}
              className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink-2 transition-colors has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-soft-ink has-focus-visible:outline-2 has-focus-visible:outline-brand"
            >
              <input
                type="radio"
                value={value}
                className="sr-only"
                {...register("type", {
                  onChange: () => {
                    const current = categories.find(
                      (c) => c.id === getValues("categoryId"),
                    );
                    if (current && current.type !== value) setValue("categoryId", "");
                  },
                })}
              />
              {value === "EXPENSE" ? t.common.expense : t.common.income}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${id}-title`} className={labelClass}>
          {text.title}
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
            {text.amountLabel}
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
            {text.category}
          </label>
          <select
            className={inputClass}
            {...field("categoryId")}
            {...register("categoryId")}
          >
            <option value="">{t.common.selectCategory}</option>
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
            {text.repeatsEvery}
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
            {text.unit}
          </label>
          <select
            className={inputClass}
            {...field("frequency")}
            {...register("frequency")}
          >
            <option value="WEEKLY">{text.units.WEEKLY}</option>
            <option value="MONTHLY">{text.units.MONTHLY}</option>
            <option value="YEARLY">{text.units.YEARLY}</option>
          </select>
          {error("frequency")}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-startDate`} className={labelClass}>
            {text.firstPayment}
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
            {text.ends}{" "}
            <span className="font-normal text-ink-3">{t.common.optional}</span>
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
