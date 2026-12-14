"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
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
import { authErrorKind } from "../utils/auth-error";

type Values = { email: string };

/**
 * Asks for a reset link. The answer is the same whether or not the address has
 * an account, so the form cannot be used to find out who is registered.
 */
export function ForgotPasswordForm() {
  const { t, href } = useI18n();
  const text = t.auth;
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const schema = useMemo(() => z.object({ email: z.email(text.emailInvalid) }), [text]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  async function onSubmit({ email }: Values) {
    setFailure(null);
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: href("/reset-password"),
    });
    if (error) {
      setFailure(
        authErrorKind(error) === "too-many-attempts" ? text.tooManyAttempts : text.failed,
      );
      return;
    }
    setSentTo(email);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {text.forgotTitle}
        </h1>
        <p className="text-sm text-ink-2">{text.forgotSubtitle}</p>
      </div>

      {sentTo ? (
        <p
          role="status"
          className="rounded-lg bg-brand-soft px-3 py-2.5 text-sm text-brand-soft-ink"
        >
          {text.resetLinkSent(sentTo)}
        </p>
      ) : (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {failure && (
            <p role="alert" className={formAlertClass}>
              {failure}
            </p>
          )}
          <div>
            <label htmlFor="forgot-email" className={labelClass}>
              {text.email}
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              className={inputClass}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "forgot-email-error" : undefined}
              {...register("email")}
            />
            {errors.email && (
              <p id="forgot-email-error" className={errorClass}>
                {errors.email.message}
              </p>
            )}
          </div>
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? text.sendingResetLink : text.sendResetLink}
          </Button>
        </form>
      )}

      <p className="text-center text-sm">
        <Link href={href("/login")} className="font-medium text-brand hover:underline">
          {text.backToLogin}
        </Link>
      </p>
    </div>
  );
}
