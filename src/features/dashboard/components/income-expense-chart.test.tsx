// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithClient } from "@/test/render";
import { IncomeExpenseChart } from "./income-expense-chart";

const months = ["2026-07", "2026-08", "2026-09"];

describe("IncomeExpenseChart", () => {
  it("explains an empty period in words and links to adding a transaction", () => {
    renderWithClient(
      <IncomeExpenseChart
        trend={months.map((month) => ({ month, income: 0, expense: 0, net: 0 }))}
      />,
    );
    expect(screen.getByText("No transactions in these months yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a transaction" })).toHaveAttribute(
      "href",
      "/en/transactions",
    );
    expect(screen.queryByText("Show data table")).not.toBeInTheDocument();
  });

  it("shows the chart and its data table once there is data", () => {
    renderWithClient(
      <IncomeExpenseChart
        trend={months.map((month) => ({ month, income: 100, expense: 50, net: 50 }))}
      />,
    );
    expect(screen.getByText("Show data table")).toBeInTheDocument();
    expect(
      screen.queryByText("No transactions in these months yet."),
    ).not.toBeInTheDocument();
  });
});
