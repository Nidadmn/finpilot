// @vitest-environment jsdom
import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/api-client";
import { makeQueryClient } from "@/lib/query/query-client";
import { server } from "@/mocks/server";
import type { ListTransactionsParams } from "../services/transaction.service";
import { useTransactions } from "./use-transactions";

/** A fresh cache per test, so no test sees another test's data. */
function renderUseTransactions(initial: ListTransactionsParams = {}) {
  const client = makeQueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook((params: ListTransactionsParams) => useTransactions(params), {
    wrapper,
    initialProps: initial,
  });
}

describe("useTransactions", () => {
  it("starts pending, then returns the first page from the mock API", async () => {
    const { result } = renderUseTransactions();
    expect(result.current.isPending).toBe(true);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.meta).toEqual({ page: 1, pageSize: 10, total: 15 });
    expect(result.current.data?.data[0]?.id).toBe("txn_015");
  });

  it("passes filters through to the API", async () => {
    const { result } = renderUseTransactions({ type: "INCOME" });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data.map((t) => t.id)).toEqual([
      "txn_009",
      "txn_008",
      "txn_001",
    ]);
  });

  it("keeps the previous page on screen while the next one loads", async () => {
    const { result, rerender } = renderUseTransactions({ page: 1 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ page: 2 });
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data?.meta.page).toBe(1);

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.meta.page).toBe(2);
    expect(result.current.data?.data).toHaveLength(5);
  });

  it("surfaces a 400 as an ApiError without retrying", async () => {
    let calls = 0;
    server.use(
      http.get("*/api/transactions", () => {
        calls += 1;
        return HttpResponse.json({ error: "Invalid query" }, { status: 400 });
      }),
    );

    const { result } = renderUseTransactions();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect(result.current.error).toMatchObject({ kind: "http", status: 400 });
    expect(calls).toBe(1);
  });
});
