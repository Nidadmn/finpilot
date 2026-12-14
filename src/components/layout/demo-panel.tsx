"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useI18n } from "@/i18n/i18n-provider";
import { useDemoMode } from "@/lib/session/use-demo-mode";
import { resetDemoData } from "@/mocks/reset";

/** In the demo only: says the data is a sample and lets the visitor start it over. */
export function DemoPanel() {
  const { t } = useI18n();
  const demo = useDemoMode();
  const [confirming, setConfirming] = useState(false);
  if (!demo) return null;
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-3">
      <p className="flex items-center gap-2 text-xs font-medium text-ink-2">
        <span aria-hidden className="size-1.5 rounded-full bg-brand" />
        {t.shell.demoData}
      </p>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-3 hover:text-ink"
      >
        <RotateCcw aria-hidden className="size-3.5" />
        {t.shell.resetDemo}
      </button>
      <ConfirmDialog
        open={confirming}
        title={t.shell.resetDemoTitle}
        description={t.shell.resetDemoConfirm}
        confirmLabel={t.shell.reset}
        onConfirm={resetDemoData}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
