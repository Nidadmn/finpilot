"use client";

import { LogOut, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";
import { accountsAvailable, leaveDemo } from "@/lib/session/app-mode";
import { authClient } from "@/lib/session/auth-client";
import { useDemoMode } from "@/lib/session/use-demo-mode";

/** Top-bar account controls: the signed-in user, or the demo's way out. */
export function AccountMenu() {
  const demo = useDemoMode();
  return demo ? <DemoControls /> : <UserMenu />;
}

function DemoBadge() {
  const { t } = useI18n();
  return (
    <span
      title={t.auth.demoBadge}
      className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-1 sm:px-2.5 text-xs font-medium text-brand-soft-ink"
    >
      <Sparkles aria-hidden className="size-3.5" />
      {/* Icon only on phones; the name stays available to screen readers. */}
      <span className="sr-only sm:not-sr-only">{t.auth.demoBadge}</span>
    </span>
  );
}

function DemoControls() {
  const { t, href } = useI18n();
  // A demo-only site has no accounts to create or switch to.
  if (!accountsAvailable()) return <DemoBadge />;
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <span className="hidden sm:inline-flex">
        <DemoBadge />
      </span>
      <Link
        href={href("/signup")}
        className="inline-flex h-8 items-center rounded-lg bg-brand px-2.5 text-[13px] font-medium text-brand-ink shadow-card hover:bg-brand-strong"
      >
        {t.auth.createAccount}
      </Link>
      <Button
        size="sm"
        variant="ghost"
        aria-label={t.auth.leaveDemo}
        title={t.auth.leaveDemo}
        onClick={() => {
          leaveDemo();
          window.location.assign(href("/login"));
        }}
      >
        <LogOut aria-hidden className="size-4 sm:hidden" />
        <span className="hidden sm:inline">{t.auth.leaveDemo}</span>
      </Button>
    </div>
  );
}

function UserMenu() {
  const { t, href } = useI18n();
  const { data } = authClient.useSession();
  const user = data?.user;

  async function signOut() {
    await authClient.signOut();
    window.location.assign(href("/login"));
  }

  return (
    <div className="relative">
      <button
        type="button"
        popoverTarget="account-menu"
        aria-label={t.auth.account}
        className="grid size-8 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-soft-ink hover:ring-3 hover:ring-(--ring)"
      >
        {user?.name.trim().charAt(0).toLocaleUpperCase() || "·"}
      </button>
      <div
        id="account-menu"
        popover="auto"
        className="fixed inset-auto top-14 right-4 m-0 w-64 rounded-xl border border-line bg-surface p-2 text-ink shadow-pop sm:right-6 lg:right-10"
      >
        {user && (
          <div className="border-b border-line px-2 pt-1 pb-2.5">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-ink-3">{user.email}</p>
          </div>
        )}
        <button
          type="button"
          onClick={signOut}
          className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink"
        >
          <LogOut aria-hidden className="size-4" />
          {t.auth.signOut}
        </button>
      </div>
    </div>
  );
}
