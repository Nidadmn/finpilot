"use client";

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
      className="min-h-5 text-sm text-emerald-700 dark:text-emerald-400"
    >
      {message}
    </p>
  );
  return { flash, node };
}
