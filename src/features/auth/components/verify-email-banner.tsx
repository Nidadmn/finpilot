"use client";

import { CheckCircle2, MailWarning } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";
import { emailAvailable } from "@/lib/session/app-mode";
import { authClient } from "@/lib/session/auth-client";
import { useDemoMode } from "@/lib/session/use-demo-mode";
import { verifyCallback, verifyOutcome } from "../utils/verify-callback";

/**
 * Asks a signed-in user to confirm their address until they have, and reports
 * the result when they come back from the link. Accounts work either way.
 */
export function VerifyEmailBanner() {
  const demo = useDemoMode();
  if (demo || !emailAvailable()) return null;
  return (
    // It reads the URL, so it streams in after the static shell.
    <Suspense>
      <Banner />
    </Suspense>
  );
}

function Banner() {
  const { t, href } = useI18n();
  const text = t.auth;
  const outcome = verifyOutcome(useSearchParams());
  const { data } = authClient.useSession();
  const [sending, setSending] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const user = data?.user;

  if (!user) return null;
  if (user.emailVerified) {
    return outcome ? (
      <p
        role="status"
        className="mb-6 flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-soft-ink"
      >
        <CheckCircle2 aria-hidden className="size-4 shrink-0" />
        {text.emailVerified}
      </p>
    ) : null;
  }

  async function resend() {
    if (!user) return;
    setSending("sending");
    const { error } = await authClient.sendVerificationEmail({
      email: user.email,
      callbackURL: verifyCallback(href("/")),
    });
    setSending(error ? "failed" : "sent");
  }

  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink-2 shadow-card"
    >
      <MailWarning aria-hidden className="size-4 shrink-0 text-ink-3" />
      <span className="min-w-0 flex-1">
        {outcome === "invalid-link"
          ? text.verifyLinkInvalid
          : text.verifyBanner(user.email)}
      </span>
      {sending === "sent" ? (
        <span className="font-medium text-brand-soft-ink">{text.verificationSent}</span>
      ) : (
        <Button size="sm" onClick={() => void resend()} disabled={sending === "sending"}>
          {sending === "sending" ? text.resendingVerification : text.resendVerification}
        </Button>
      )}
      {sending === "failed" && <span className="w-full text-danger">{text.failed}</span>}
    </div>
  );
}
