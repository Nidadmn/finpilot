"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  errorClass,
  formAlertClass,
  inputClass,
  labelClass,
} from "@/components/ui/field-styles";
import { useI18n } from "@/i18n/i18n-provider";
import { authClient } from "@/lib/session/auth-client";
import { MIN_PASSWORD_LENGTH } from "../password-policy";
import { authErrorKind } from "../utils/auth-error";

type Values = { password: string; confirm: string };
type State = "form" | "done" | "invalid-link";

/**
 * The page a reset email links to. Better Auth checks the token first and
 * sends the browser here with ?token=… or, for a used or expired one, ?error=….
 */
export function ResetPasswordForm() {
  const { t, href } = useI18n();
  const text = t.auth;
  const params = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<State>(
    token && !params.get("error") ? "form" : "invalid-link",
  );
  const [failure, setFailure] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z
        .object({
          password: z
            .string()
            .min(MIN_PASSWORD_LENGTH, text.passwordTooShort(MIN_PASSWORD_LENGTH)),
          confirm: z.string(),
        })
        .refine((v) => v.password === v.confirm, {
          message: text.passwordsDiffer,
          path: ["confirm"],
        }),
    [text],
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  async function onSubmit({ password }: Values) {
    setFailure(null);
    const { error } = await authClient.resetPassword({
      newPassword: password,
      token: token ?? "",
    });
    if (!error) return setState("done");
    if (error.code === "INVALID_TOKEN") return setState("invalid-link");
    const kind = authErrorKind(error);
    setFailure(
      kind === "too-many-attempts"
        ? text.tooManyAttempts
        : kind === "password-too-short"
          ? text.passwordTooShort(MIN_PASSWORD_LENGTH)
          : text.failed,
    );
  }

  const heading = (
    <div className="space-y-1.5">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">
        {text.resetTitle}
      </h1>
      {state === "form" && <p className="text-sm text-ink-2">{text.resetSubtitle}</p>}
    </div>
  );

  if (state !== "form") {
    const done = state === "done";
    return (
      <div className="space-y-6">
        {heading}
        <p
          role={done ? "status" : "alert"}
          className={
            done
              ? "rounded-lg bg-brand-soft px-3 py-2.5 text-sm text-brand-soft-ink"
              : formAlertClass
          }
        >
          {done ? text.resetDone : text.resetLinkInvalid}
        </p>
        <Link
          href={href(done ? "/login" : "/forgot-password")}
          className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-ink shadow-card hover:bg-brand-strong"
        >
          {done ? text.login : text.requestNewLink}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {heading}
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {failure && (
          <p role="alert" className={formAlertClass}>
            {failure}
          </p>
        )}
        <div>
          <label htmlFor="reset-password" className={labelClass}>
            {text.newPassword}
          </label>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={
              errors.password ? "reset-password-error" : "reset-password-hint"
            }
            {...register("password")}
          />
          {errors.password ? (
            <p id="reset-password-error" className={errorClass}>
              {errors.password.message}
            </p>
          ) : (
            <p id="reset-password-hint" className="mt-1.5 text-xs text-ink-3">
              {text.passwordHint(MIN_PASSWORD_LENGTH)}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="reset-confirm" className={labelClass}>
            {text.confirmPassword}
          </label>
          <input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            aria-invalid={errors.confirm ? true : undefined}
            aria-describedby={errors.confirm ? "reset-confirm-error" : undefined}
            {...register("confirm")}
          />
          {errors.confirm && (
            <p id="reset-confirm-error" className={errorClass}>
              {errors.confirm.message}
            </p>
          )}
        </div>
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? text.savingPassword : text.savePassword}
        </Button>
      </form>
    </div>
  );
}
