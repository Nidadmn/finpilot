"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Sparkles } from "lucide-react";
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
import { safeNext } from "@/lib/session/access";
import {
  emailAvailable,
  enterDemo,
  leaveDemo,
  mockingSetting,
} from "@/lib/session/app-mode";
import { authClient } from "@/lib/session/auth-client";
import { MIN_PASSWORD_LENGTH } from "../password-policy";
import { authErrorKind, type AuthErrorKind } from "../utils/auth-error";
import { verifyCallback } from "../utils/verify-callback";

type Mode = "login" | "signup";
type Values = { name: string; email: string; password: string };

export function AuthForm({ mode }: { mode: Mode }) {
  const { t, href } = useI18n();
  const text = t.auth;
  const next = safeNext(useSearchParams().get("next"), href("/"));
  const [failure, setFailure] = useState<AuthErrorKind | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        name:
          mode === "signup"
            ? z.string().trim().min(1, text.nameRequired).max(60)
            : z.string(),
        email: z.email(text.emailInvalid),
        password:
          mode === "signup"
            ? z
                .string()
                .min(MIN_PASSWORD_LENGTH, text.passwordTooShort(MIN_PASSWORD_LENGTH))
            : z.string().min(1, text.invalidCredentials),
      }),
    [mode, text],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function onSubmit(values: Values) {
    setFailure(null);
    const { error } =
      mode === "signup"
        ? await authClient.signUp.email({
            name: values.name.trim(),
            email: values.email,
            password: values.password,
            // Where the verification email link lands (and the language it is written in).
            callbackURL: verifyCallback(href("/")),
          })
        : await authClient.signIn.email({
            email: values.email,
            password: values.password,
          });
    if (error) {
      setFailure(authErrorKind(error));
      return;
    }
    // A full page load: the proxy sees the new session and the demo worker stays off.
    leaveDemo();
    window.location.assign(next);
  }

  function startDemo() {
    enterDemo();
    window.location.assign(href("/"));
  }

  const failureText: Record<AuthErrorKind, string> = {
    "invalid-credentials": text.invalidCredentials,
    "email-taken": text.emailTaken,
    "password-too-short": text.passwordTooShort(MIN_PASSWORD_LENGTH),
    "too-many-attempts": text.tooManyAttempts,
    failed: text.failed,
  };

  const isSignup = mode === "signup";
  const otherPage = isSignup ? "/login" : "/signup";
  const otherHref = `${href(otherPage)}${next === href("/") ? "" : `?next=${encodeURIComponent(next)}`}`;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {isSignup ? text.signupTitle : text.loginTitle}
        </h1>
        <p className="text-sm text-ink-2">
          {isSignup ? text.signupSubtitle : text.loginSubtitle}
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {failure && (
          <p role="alert" className={formAlertClass}>
            {failureText[failure]}
          </p>
        )}

        {isSignup && (
          <div>
            <label htmlFor="auth-name" className={labelClass}>
              {text.name}
            </label>
            <input
              id="auth-name"
              autoComplete="name"
              className={inputClass}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "auth-name-error" : undefined}
              {...register("name")}
            />
            {errors.name && (
              <p id="auth-name-error" className={errorClass}>
                {errors.name.message}
              </p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className={labelClass}>
            {text.email}
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            className={inputClass}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "auth-email-error" : undefined}
            {...register("email")}
          />
          {errors.email && (
            <p id="auth-email-error" className={errorClass}>
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="auth-password" className={labelClass}>
              {text.password}
            </label>
            {!isSignup && emailAvailable() && (
              <Link
                href={href("/forgot-password")}
                className="text-xs font-medium text-brand hover:underline"
              >
                {text.forgotPassword}
              </Link>
            )}
          </div>
          <input
            id="auth-password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            className={inputClass}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={
              errors.password
                ? "auth-password-error"
                : isSignup
                  ? "auth-password-hint"
                  : undefined
            }
            {...register("password")}
          />
          {errors.password ? (
            <p id="auth-password-error" className={errorClass}>
              {errors.password.message}
            </p>
          ) : (
            isSignup && (
              <p id="auth-password-hint" className="mt-1.5 text-xs text-ink-3">
                {text.passwordHint(MIN_PASSWORD_LENGTH)}
              </p>
            )
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? isSignup
              ? text.signingUp
              : text.loggingIn
            : isSignup
              ? text.signup
              : text.login}
        </Button>
      </form>

      <p className="text-center text-sm text-ink-2">
        {isSignup ? text.haveAccount : text.noAccount}{" "}
        <Link href={otherHref} className="font-medium text-brand hover:underline">
          {isSignup ? text.toLogin : text.toSignup}
        </Link>
      </p>

      {mockingSetting() !== "never" && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-xs text-ink-3">
            <span className="h-px flex-1 bg-line" />
            {text.or}
            <span className="h-px flex-1 bg-line" />
          </div>
          <Button className="w-full" onClick={startDemo}>
            <Sparkles aria-hidden />
            {text.tryDemo}
          </Button>
          <p className="text-center text-xs text-ink-3">{text.demoHint}</p>
        </div>
      )}
    </div>
  );
}
