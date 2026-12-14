"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { inputClass, labelClass } from "@/components/ui/field-styles";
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
      <div>
        <label htmlFor={`${id}-name`} className={labelClass}>
          Name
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
            Target (₺)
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
            Target date <span className="font-normal text-zinc-500">(optional)</span>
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
