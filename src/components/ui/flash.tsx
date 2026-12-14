"use client";

import { Check } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

/** A short confirmation ("Added Coffee") that screen readers announce too. */
export function useFlash(durationMs = 4000) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), durationMs);
    return () => clearTimeout(timer);
  }, [message, durationMs]);

  const flash = useCallback((text: string) => setMessage(text), []);
  const node = (
    <p
      role="status"
      aria-live="polite"
      className="flex min-h-5 items-center gap-1.5 text-sm font-medium text-brand-soft-ink"
    >
      {message && <Check aria-hidden className="size-4 text-brand" />}
      {message}
    </p>
  );
  return { flash, node };
}
