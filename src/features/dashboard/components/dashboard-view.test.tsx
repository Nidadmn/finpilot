// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { useDeleteTransaction } from "@/features/transactions/hooks/use-transaction-mutations";
import { server } from "@/mocks/server";
import { renderWithClient } from "@/test/render";
import { DashboardView } from "./dashboard-view";

// The label sits in the tile's header row; the tile is that row's parent.
const tile = (label: string) =>
  screen.getByText(label, { selector: "p" }).parentElement!.parentElement!;
const chartRow = (month: string) =>
  within(screen.getByRole("table", { name: "Income and expenses per month" }))
    .getByRole("rowheader", { name: month })
    .closest("tr")!;

function DeleteConcertTicket() {
  const remove = useDeleteTransaction();
  return <Button onClick={() => remove.mutate("txn_015")}>Delete concert</Button>;
}

describe("DashboardView", () => {
  it("shows the month's cards, trend and top spending", async () => {
    renderWithClient(<DashboardView month="2026-11" onMonthChange={() => {}} />);
    await screen.findByText("Balance");

    expect(tile("Income")).toHaveTextContent("₺35,000.00");
    expect(tile("Income")).toHaveTextContent("-11% vs Oct");
    expect(tile("Expenses")).toHaveTextContent("₺16,979.25");
    expect(tile("Net")).toHaveTextContent("₺18,020.75");
    expect(tile("Net")).toHaveTextContent("51% of income saved");
    expect(tile("Balance")).toHaveTextContent("₺85,200.50");

    expect(chartRow("October 2026")).toHaveTextContent("₺39,500.00");
    expect(await screen.findByText("Rent")).toBeInTheDocument();
  });

  // Exit criterion of step 12: deleting a transaction updates totals and chart.
  it("updates totals and chart data after a transaction is deleted", async () => {
    const { user } = renderWithClient(
      <>
        <DashboardView month="2026-11" onMonthChange={() => {}} />
        <DeleteConcertTicket />
      </>,
    );
    await screen.findByText("Balance");
    expect(chartRow("November 2026")).toHaveTextContent("₺16,979.25");

    await user.click(screen.getByRole("button", { name: "Delete concert" }));

    await waitFor(() => expect(tile("Expenses")).toHaveTextContent("₺16,180.25"));
    expect(tile("Net")).toHaveTextContent("₺18,819.75");
    expect(tile("Balance")).toHaveTextContent("₺85,999.50");
    expect(chartRow("November 2026")).toHaveTextContent("₺16,180.25");
    expect(screen.queryByText("Entertainment")).not.toBeInTheDocument();
  });

  it("moves between months", async () => {
    const onMonthChange = vi.fn();
    const { user } = renderWithClient(
      <DashboardView month="2026-12" onMonthChange={onMonthChange} />,
    );
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(onMonthChange.mock.calls).toEqual([["2026-11"], ["2027-01"]]);
  });

  it("explains an empty month instead of showing blanks", async () => {
    renderWithClient(<DashboardView month="2027-01" onMonthChange={() => {}} />);
    await screen.findByText("Balance");
    expect(tile("Net")).toHaveTextContent("No income this month");
    expect(tile("Income")).toHaveTextContent("No data vs Dec");
    expect(screen.getByText("No expenses this month.")).toBeInTheDocument();
  });

  it("recovers on its own when a temporary server error clears", async () => {
    server.use(
      http.get("*/api/dashboard/summary", () => HttpResponse.json({}, { status: 503 }), {
        once: true,
      }),
    );
    renderWithClient(<DashboardView month="2026-11" onMonthChange={() => {}} />);
    // 5xx is retried by the client defaults; the one-off failure is never seen.
    expect(await screen.findByText("Balance", {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error with a working retry when the request itself is rejected", async () => {
    server.use(
      http.get("*/api/dashboard/summary", () => HttpResponse.json({}, { status: 400 }), {
        once: true,
      }),
    );
    const { user } = renderWithClient(
      <DashboardView month="2026-11" onMonthChange={() => {}} />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The request was not valid",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Balance")).toBeInTheDocument();
  });
});
