import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useI18n } from "@/i18n/i18n-provider";
import type { Category } from "../schemas/category.schema";
import { categoryKeys } from "../queries/category-keys";
import { categoryService } from "../services/category.service";

/**
 * Categories change rarely, so they stay fresh for five minutes. Built-in
 * categories are shown in the UI language; the cache keeps the API's data.
 */
export function useCategories() {
  const { t } = useI18n();
  const localize = useCallback(
    (list: Category[]) => list.map((c) => ({ ...c, name: t.categories[c.id] ?? c.name })),
    [t],
  );
  return useQuery({
    queryKey: categoryKeys.list(),
    queryFn: ({ signal }) => categoryService.list({ signal }),
    staleTime: 5 * 60_000,
    select: localize,
  });
}

/** Lookup table for rendering: category id -> category. */
export function useCategoriesById(): ReadonlyMap<string, Category> {
  const { data } = useCategories();
  return useMemo(() => new Map((data ?? []).map((c) => [c.id, c])), [data]);
}
