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
  goalFormSchema,
  type GoalFormInput,
  type GoalFormValues,
} from "../schemas/goal.schema";

const FORM_FIELDS = ["name", "targetAmount", "targetDate"] as const;
type FormField = (typeof FORM_FIELDS)[number];

export function GoalForm({
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  defaultValues: GoalFormInput;
  submitLabel: string;
  onSubmit: (values: GoalFormValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const { t, tm } = useI18n();
  const id = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormInput, unknown, GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues,
  });

  async function submit(values: GoalFormValues) {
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
        <label htmlFor={`${id}-name`} className={labelClass}>
          {t.goals.name}
        </label>
        <input
          type="text"
          className={inputClass}
          {...field("name")}
          {...register("name")}
        />
        {error("name")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-targetAmount`} className={labelClass}>
            {t.goals.target}
          </label>
          <input
            type="text"
            inputMode="decimal"
            placeholder="25000"
            className={inputClass}
            {...field("targetAmount")}
            {...register("targetAmount")}
          />
          {error("targetAmount")}
        </div>
        <div>
          <label htmlFor={`${id}-targetDate`} className={labelClass}>
            {t.goals.targetDate}{" "}
            <span className="font-normal text-ink-3">{t.common.optional}</span>
          </label>
          <input
            type="date"
            className={inputClass}
            {...field("targetDate")}
            {...register("targetDate")}
          />
          {error("targetDate")}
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
