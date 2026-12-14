import { Navigation2 } from "lucide-react";

/** Logo mark and name. `compact` keeps only the mark on phones, where the top bar is tight. */
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-ink shadow-card">
        <Navigation2 aria-hidden className="size-4 rotate-45" strokeWidth={2.5} />
      </span>
      <span
        className={`text-[15px] font-semibold tracking-tight text-ink ${compact ? "sr-only sm:not-sr-only" : ""}`}
      >
        FinPilot
      </span>
    </span>
  );
}
