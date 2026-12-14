import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Category } from "../schemas/category.schema";
import { categoryKeys } from "../queries/category-keys";
import { categoryService } from "../services/category.service";

/** Categories change rarely, so they stay fresh for five minutes. */
export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.list(),
    queryFn: ({ signal }) => categoryService.list({ signal }),
    staleTime: 5 * 60_000,
  });
}

/** Lookup table for rendering: category id -> category. */
export function useCategoriesById(): ReadonlyMap<string, Category> {
  const { data } = useCategories();
  return useMemo(() => new Map((data ?? []).map((c) => [c.id, c])), [data]);
}
