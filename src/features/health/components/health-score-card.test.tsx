// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { usePayRecurring } from "@/features/recurring/hooks/use-recurring";
import { db } from "@/mocks/db";
import { server } from "@/mocks/server";
import { renderWithClient } from "@/test/render";
import { HealthScoreCard } from "./health-score-card";

const part = (name: string) =>
  within(screen.getByRole("list", { name: "Score breakdown" }))
    .getByText(name)
    .closest("li")!;

function PayMetro() {
  const pay = usePayRecurring();
  return <Button onClick={() => pay.mutate("rec_metro")}>Pay metro</Button>;
}

describe("HealthScoreCard", () => {
  it("shows the score, its band and how each part was judged", async () => {
    renderWithClient(<HealthScoreCard />);
    await screen.findByText("Excellent");

    expect(screen.getByText("As of 14 Nov 2026")).toBeInTheDocument();
    expect(screen.getByText("88")).toBeInTheDocument();
    expect(screen.getByText("Most room to improve: Emergency fund.")).toBeInTheDocument();

    expect(part("Savings rate")).toHaveTextContent("35% of score");
    expect(part("Savings rate")).toHaveTextContent(
      "You kept 54% of your income. Keeping 20% scores full marks.",
    );
    expect(part("Emergency fund")).toHaveTextContent("covers 5.0 months of spending");
    expect(part("Budgets")).toHaveTextContent("4 of 5 budgets are within their limit");
    expect(part("Bills on time")).toHaveTextContent(
      "4 of 5 recurring payments are up to date",
    );
    expect(part("Spending stability")).toHaveTextContent("not counted");
    expect(part("Spending stability")).toHaveTextContent("Needs 3 months of history.");
    expect(within(part("Spending stability")).queryByRole("meter")).toBeNull();
  });

  it("recalculates when a bill is paid elsewhere, with every side effect", async () => {
    const { user } = renderWithClient(
      <>
        <HealthScoreCard />
        <PayMetro />
      </>,
    );
    await screen.findByText("88");
    await user.click(screen.getByRole("button", { name: "Pay metro" }));

    // Bills are all up to date now, but the ₺250 top-up also pushes
    // Transport (₺520 of ₺600) over its budget: the total drops to 85.
    await waitFor(() =>
      expect(part("Bills on time")).toHaveTextContent("5 of 5 recurring payments"),
    );
    expect(part("Budgets")).toHaveTextContent("3 of 5 budgets are within their limit");
    expect(screen.getByText("85")).toBeInTheDocument();
  });

  it("explains what is missing instead of a score", async () => {
    for (const t of db.transactions.all()) {
      if (t.date < "2026-11-01") db.transactions.remove(t.id);
    }
    renderWithClient(<HealthScoreCard />);
    expect(await screen.findByText("Not enough data yet")).toBeInTheDocument();
    expect(
      screen.getByText(/at least 2 months of transactions; there is 1 so far/),
    ).toBeInTheDocument();
  });

  it("shows an error with a retry when the report fails", async () => {
    server.use(
      http.get("*/api/health", () => HttpResponse.json({ error: "x" }, { status: 400 })),
    );
    renderWithClient(<HealthScoreCard />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
  });
});
