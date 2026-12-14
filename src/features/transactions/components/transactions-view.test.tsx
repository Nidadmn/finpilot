// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/server";
import { renderWithClient } from "@/test/render";
import { updateFilters, type TransactionFilters } from "../utils/transaction-filters";
import { TransactionsView } from "./transactions-view";

/** Stands in for the URL: same update rules, kept in memory. */
function Harness({ initial = {} }: { initial?: TransactionFilters }) {
  const [filters, setFilters] = useState(initial);
  return (
    <TransactionsView
      filters={filters}
      onFiltersChange={(patch) => setFilters((f) => updateFilters(f, patch))}
      onClearFilters={() => setFilters({})}
    />
  );
}

const titles = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[1]?.textContent);

describe("TransactionsView", () => {
  it("shows a loading state, then the first page from the API", async () => {
    renderWithClient(<Harness />);
    expect(
      screen.getByRole("status", { name: "Loading transactions" }),
    ).toBeInTheDocument();

    expect(await screen.findByText("Concert Ticket")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(11); // header + 10
    expect(screen.getByText("Showing", { exact: false })).toHaveTextContent(
      "Showing 1–10 of 15",
    );
  });

  it("filters by type through the filter bar", async () => {
    const { user } = renderWithClient(<Harness />);
    await screen.findByText("Concert Ticket");

    await user.selectOptions(screen.getByLabelText("Type"), "INCOME");
    await screen.findByText("Showing", { exact: false });
    await expect
      .poll(titles)
      .toEqual(["Monthly Salary", "Freelance Project", "Monthly Salary"]);
  });

  it("pages forward", async () => {
    const { user } = renderWithClient(<Harness />);
    await screen.findByText("Concert Ticket");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await expect
      .poll(() => screen.getByText("Showing", { exact: false }).textContent)
      .toBe("Showing 11–15 of 15");
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("offers to clear filters when nothing matches", async () => {
    const { user } = renderWithClient(
      <Harness initial={{ search: "nothing like this" }} />,
    );
    expect(
      await screen.findByText("No transactions match these filters"),
    ).toBeInTheDocument();

    const clearButtons = screen.getAllByRole("button", { name: "Clear filters" });
    await user.click(clearButtons[clearButtons.length - 1]!);
    expect(await screen.findByText("Concert Ticket")).toBeInTheDocument();
  });

  it("shows a readable error and recovers on retry", async () => {
    server.use(
      http.get("*/api/transactions", () => HttpResponse.json({}, { status: 400 }), {
        once: true,
      }),
    );
    const { user } = renderWithClient(<Harness />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The request was not valid",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Concert Ticket")).toBeInTheDocument();
  });
});
