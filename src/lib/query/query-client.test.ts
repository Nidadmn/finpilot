import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/api-client";
import { makeQueryClient, shouldRetry } from "./query-client";

const http = (status: number) => new ApiError("x", "http", status);

describe("shouldRetry", () => {
  it.each([
    ["400 bad query", http(400)],
    ["404 not found", http(404)],
    ["invalid response shape", new ApiError("x", "invalid-response", 200)],
  ])("does not retry %s", (_, error) => {
    expect(shouldRetry(0, error)).toBe(false);
  });

  it.each([
    ["500 server error", http(500)],
    ["503 unavailable", http(503)],
    ["network failure", new ApiError("x", "network", 0)],
    ["unknown error", new Error("boom")],
  ])("retries %s", (_, error) => {
    expect(shouldRetry(0, error)).toBe(true);
  });

  it("gives up after two retries", () => {
    expect(shouldRetry(1, http(500))).toBe(true);
    expect(shouldRetry(2, http(500))).toBe(false);
  });
});

describe("makeQueryClient invalidation by domain", () => {
  async function setup() {
    const client = makeQueryClient();
    const fetchers = {
      list: vi.fn().mockResolvedValue("list"),
      usage: vi.fn().mockResolvedValue("usage"),
      categories: vi.fn().mockResolvedValue("categories"),
    };
    const observe = (
      queryKey: string[],
      queryFn: () => Promise<string>,
      dependsOn?: ["transactions"],
    ) =>
      client.fetchQuery({
        queryKey,
        queryFn,
        meta: dependsOn ? { dependsOn } : undefined,
      });
    await observe(["transactions", "list"], fetchers.list);
    await observe(["budgets", "usage"], fetchers.usage, ["transactions"]);
    await observe(["categories"], fetchers.categories);
    return { client, fetchers };
  }

  const stale = (client: ReturnType<typeof makeQueryClient>, key: string[]) =>
    client.getQueryState(key)?.isInvalidated;

  it("refreshes queries of the affected domain and those depending on it", async () => {
    const { client } = await setup();
    await client
      .getMutationCache()
      .build(client, {
        mutationFn: async () => "ok",
        meta: { affects: ["transactions"] },
      })
      .execute(undefined);

    expect(stale(client, ["transactions", "list"])).toBe(true);
    expect(stale(client, ["budgets", "usage"])).toBe(true);
    expect(stale(client, ["categories"])).toBe(false);
  });

  it("leaves everything alone for a mutation that declares nothing", async () => {
    const { client } = await setup();
    await client
      .getMutationCache()
      .build(client, { mutationFn: async () => "ok" })
      .execute(undefined);
    expect(stale(client, ["transactions", "list"])).toBe(false);
  });

  it("also refreshes after a failed write", async () => {
    const { client } = await setup();
    await client
      .getMutationCache()
      .build(client, {
        mutationFn: async () => {
          throw new Error("refused");
        },
        retry: false,
        meta: { affects: ["transactions"] },
      })
      .execute(undefined)
      .catch(() => {});
    expect(stale(client, ["transactions", "list"])).toBe(true);
  });
});
