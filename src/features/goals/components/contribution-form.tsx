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
import { applyServerErrors } from "@/lib/forms/server-errors";
import {
  contributionFormSchema,
  type ContributionFormInput,
  type ContributionFormValues,
} from "../schemas/goal.schema";

const FORM_FIELDS = ["amount", "date"] as const;
type FormField = (typeof FORM_FIELDS)[number];

export function ContributionForm({
  defaultValues,
  onSubmit,
  onCancel,
}: {
  defaultValues: ContributionFormInput;
  onSubmit: (values: ContributionFormValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const { t, tm } = useI18n();
  const id = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContributionFormInput, unknown, ContributionFormValues>({
    resolver: zodResolver(contributionFormSchema),
    defaultValues,
  });

  async function submit(values: ContributionFormValues) {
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-amount`} className={labelClass}>
            {t.goals.amount}
          </label>
          <input
            type="text"
            inputMode="decimal"
            placeholder="500"
            className={inputClass}
            {...field("amount")}
            {...register("amount")}
          />
          {error("amount")}
        </div>
        <div>
          <label htmlFor={`${id}-date`} className={labelClass}>
            {t.goals.date}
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
          {isSubmitting ? t.common.saving : t.goals.addMoney}
        </Button>
      </div>
    </form>
  );
}
