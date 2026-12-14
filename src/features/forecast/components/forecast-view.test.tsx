// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { usePayRecurring } from "@/features/recurring/hooks/use-recurring";
import { renderWithClient } from "@/test/render";
import { ForecastView } from "./forecast-view";

const tile = (label: string) => screen.getByText(label, { selector: "p" }).parentElement!;
const knownPayments = () =>
  within(screen.getByRole("table", { name: "Known payments in the forecast period" }))
    .getAllByRole("row")
    .slice(1)
    .map((r) => r.textContent);

function PayMetro() {
  const pay = usePayRecurring();
  return <Button onClick={() => pay.mutate("rec_metro")}>Pay metro</Button>;
}

describe("ForecastView", () => {
  it("shows both scenarios, the lowest point and today's balance", async () => {
    renderWithClient(<ForecastView />);
    await screen.findByText("In 90 days (base)");

    expect(tile("Today")).toHaveTextContent("₺85,200.50");
    expect(tile("Lowest point (conservative)")).toHaveTextContent("Stays above zero");
    expect(
      screen
        .getByRole("table", { name: "Projected balance per day" })
        .querySelectorAll("tbody tr"),
    ).toHaveLength(90);
  });

  it("explains its assumptions, including what it left out to avoid double counting", async () => {
    renderWithClient(<ForecastView />);
    await screen.findByText("How this is worked out");

    expect(
      screen.getByText(/average of the last 45 days: about ₺228.88 spent and ₺100.00/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /4 past transactions were recorded from them, so they are left out of the average/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no irregular income, and everyday spending 10% higher/),
    ).toBeInTheDocument();
  });

  it("lists known payments, an overdue one assumed paid now", async () => {
    renderWithClient(<ForecastView />);
    await screen.findByText("Known payments ahead");

    const [first, second] = knownPayments();
    expect(first).toContain("15 Nov 2026");
    expect(first).toContain("Metro card top-up(overdue, assumed paid now)");
    expect(first).toContain("−₺250.00");
    expect(second).toContain("16 Nov 2026");
    expect(knownPayments().some((r) => r?.includes("Monthly Salary+₺35,000.00"))).toBe(
      true,
    );
  });

  it("switches the horizon", async () => {
    const { user } = renderWithClient(<ForecastView />);
    await screen.findByText("In 90 days (base)");

    await user.click(screen.getByRole("button", { name: "30 days" }));

    expect(await screen.findByText("In 30 days (base)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "30 days" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen
        .getByRole("table", { name: "Projected balance per day" })
        .querySelectorAll("tbody tr"),
    ).toHaveLength(30);
  });

  it("drops a payment from the known list once it is recorded", async () => {
    const { user } = renderWithClient(
      <>
        <ForecastView />
        <PayMetro />
      </>,
    );
    await screen.findByText("Known payments ahead");
    expect(knownPayments()[0]).toContain("overdue");

    await user.click(screen.getByRole("button", { name: "Pay metro" }));

    await waitFor(() => expect(knownPayments()[0]).not.toContain("overdue"));
    expect(
      screen.getByText(/5 past transactions were recorded from them/),
    ).toBeInTheDocument();
  });
});
