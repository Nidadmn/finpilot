"use client";

import { useFlash } from "@/components/ui/flash";
import { GoalsView } from "@/features/goals/components/goals-view";

export function GoalsPageClient() {
  const { flash, node } = useFlash(6000);
  return (
    <div className="space-y-2">
      {node}
      <GoalsView onMessage={flash} />
    </div>
  );
}
