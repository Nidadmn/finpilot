import { describe, expect, it } from "vitest";
import { findDatabaseUrl } from "./database-url.mjs";

describe("findDatabaseUrl", () => {
  it("prefers DATABASE_URL", () => {
    expect(
      findDatabaseUrl({ DATABASE_URL: "postgres://a", POSTGRES_URL: "postgres://b" }),
    ).toEqual({ name: "DATABASE_URL", url: "postgres://a" });
  });

  it("falls back to POSTGRES_URL", () => {
    expect(findDatabaseUrl({ POSTGRES_URL: "postgres://b" })?.name).toBe("POSTGRES_URL");
  });

  it("finds a prefixed name from the Neon integration", () => {
    expect(
      findDatabaseUrl({
        STORAGE_DATABASE_URL_UNPOOLED: "postgres://direct",
        STORAGE_POSTGRES_URL_NON_POOLING: "postgres://direct",
        STORAGE_POSTGRES_URL: "postgres://pooled-pg",
        STORAGE_DATABASE_URL: "postgres://pooled",
      }),
    ).toEqual({ name: "STORAGE_DATABASE_URL", url: "postgres://pooled" });
  });

  it("ignores blank values and returns nothing when no database is configured", () => {
    expect(findDatabaseUrl({ DATABASE_URL: "  ", OTHER: "x" })).toBeUndefined();
    expect(findDatabaseUrl({})).toBeUndefined();
  });
});
