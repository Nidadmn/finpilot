import { describe, expect, it } from "vitest";
import { parseCalendarDate } from "@/lib/finance/calendar-date";
import {
  hasActiveFilters,
  parseFilters,
  toSearchString,
  updateFilters,
} from "./transaction-filters";

const parse = (query: string) => parseFilters(new URLSearchParams(query));

describe("parseFilters", () => {
  it("reads every supported filter", () => {
    expect(
      parse(
        "type=EXPENSE&categoryId=food&startDate=2026-11-01&endDate=2026-11-30&search=coffee&page=2&pageSize=20",
      ),
    ).toEqual({
      type: "EXPENSE",
      categoryId: "food",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      search: "coffee",
      page: 2,
      pageSize: 20,
    });
  });

  it("returns no filters for an empty URL", () => {
    expect(parse("")).toEqual({});
  });

  it("leaves out defaults so equal views share one cache key", () => {
    expect(parse("page=1&pageSize=10")).toEqual({});
  });

  it("drops only the invalid fields", () => {
    expect(parse("type=TRANSFER&categoryId=food&page=abc")).toEqual({
      categoryId: "food",
    });
  });

  it("drops an end date before the start date but keeps the start", () => {
    expect(parse("startDate=2026-11-30&endDate=2026-11-01")).toEqual({
      startDate: "2026-11-30",
    });
  });

  it("ignores unknown and empty parameters", () => {
    expect(parse("utm_source=mail&search=")).toEqual({});
  });
});

describe("toSearchString", () => {
  it("writes a stable query string without defaults", () => {
    expect(toSearchString({ page: 1, search: "rent", type: "EXPENSE" })).toBe(
      "type=EXPENSE&search=rent",
    );
  });

  it("round-trips through parseFilters", () => {
    const filters = {
      type: "INCOME" as const,
      startDate: parseCalendarDate("2026-10-01"),
      page: 3,
    };
    expect(parse(toSearchString(filters))).toEqual(filters);
  });
});

describe("updateFilters", () => {
  it("resets to page 1 when a filter changes", () => {
    expect(updateFilters({ page: 3, type: "EXPENSE" }, { type: "INCOME" })).toEqual({
      type: "INCOME",
    });
  });

  it("keeps filters when only the page changes", () => {
    expect(updateFilters({ type: "EXPENSE" }, { page: 2 })).toEqual({
      type: "EXPENSE",
      page: 2,
    });
  });

  it("removes a filter set to undefined", () => {
    expect(
      updateFilters({ search: "rent", type: "EXPENSE" }, { search: undefined }),
    ).toEqual({ type: "EXPENSE" });
  });
});

describe("hasActiveFilters", () => {
  it("ignores paging", () => {
    expect(hasActiveFilters({ page: 2, pageSize: 20 })).toBe(false);
    expect(hasActiveFilters({ search: "x" })).toBe(true);
  });
});
