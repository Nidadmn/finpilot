"use client";

import { useFlash } from "@/components/ui/flash";
import { RecurringView } from "@/features/recurring/components/recurring-view";

export function RecurringPageClient() {
  const { flash, node } = useFlash(6000);
  return (
    <div className="space-y-2">
      {node}
      <RecurringView onMessage={flash} />
    </div>
  );
}
