"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  parseFilters,
  toSearchString,
  updateFilters,
  type TransactionFiltersPatch,
} from "../utils/transaction-filters";

/**
 * Filters live in the URL, so a filtered view survives a reload and can be
 * shared as a link. Uses replace, not push: each keystroke is not a history entry.
 * Must render inside <Suspense> (useSearchParams with Cache Components).
 */
export function useTransactionFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo(
    () => parseFilters(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const navigate = useCallback(
    (query: string) =>
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }),
    [router, pathname],
  );

  const setFilters = useCallback(
    (patch: TransactionFiltersPatch) =>
      navigate(toSearchString(updateFilters(filters, patch))),
    [filters, navigate],
  );

  const clearFilters = useCallback(() => navigate(""), [navigate]);

  return { filters, setFilters, clearFilters };
}
