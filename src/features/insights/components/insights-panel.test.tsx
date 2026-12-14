// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { useCreateBudget } from "@/features/budgets/hooks/use-budgets";
import { db } from "@/mocks/db";
import { renderWithClient } from "@/test/render";
import { InsightsPanel } from "./insights-panel";

const items = () =>
  within(screen.getByRole("list", { name: "Insights" }))
    .getAllByRole("listitem")
    .map((li) => li.textContent);

function BudgetRestaurantsTightly() {
  const create = useCreateBudget();
  return (
    <Button
      onClick={() => create.mutate({ categoryId: "restaurants", monthlyLimit: 50000 })}
    >
      Tight restaurant budget
    </Button>
  );
}

describe("InsightsPanel", () => {
  it("shows the most urgent findings first, labelled in words", async () => {
    renderWithClient(<InsightsPanel month="2026-11" />);
    await screen.findByRole("list", { name: "Insights" });

    const [first, second] = items();
    expect(first).toContain("Needs attention");
    expect(first).toContain("Entertainment is over budget");
    expect(first).toContain("₺799.00 spent of ₺500.00, ₺299.00 over.");
    expect(second).toContain("Metro card top-up is overdue");
    expect(items()).toHaveLength(5);
    expect(screen.getByText("4 more, less urgent.")).toBeInTheDocument();
  });

  it("links each finding to where it can be acted on", async () => {
    renderWithClient(<InsightsPanel month="2026-11" />);
    const list = await screen.findByRole("list", { name: "Insights" });
    expect(within(list).getAllByRole("link", { name: "Budgets" })[0]).toHaveAttribute(
      "href",
      "/en/budgets?month=2026-11",
    );
  });

  it("refreshes when another screen changes a budget", async () => {
    db.budgets.remove("bud_restaurants");
    const { user } = renderWithClient(
      <>
        <InsightsPanel month="2026-11" limit={20} />
        <BudgetRestaurantsTightly />
      </>,
    );
    await screen.findByRole("list", { name: "Insights" });
    expect(items().join()).not.toContain("Restaurants is over budget");

    await user.click(screen.getByRole("button", { name: "Tight restaurant budget" }));

    await waitFor(() => expect(items().join()).toContain("Restaurants is over budget"));
  });

  it("says when there is nothing to report", async () => {
    renderWithClient(<InsightsPanel month="2027-03" />);
    expect(await screen.findByText("No transactions this month")).toBeInTheDocument();
  });
});
