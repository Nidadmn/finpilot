import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/api-client";
import { shouldRetry } from "./query-client";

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
