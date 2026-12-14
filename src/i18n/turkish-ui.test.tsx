// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BudgetsView } from "@/features/budgets/components/budgets-view";
import { TransactionsView } from "@/features/transactions/components/transactions-view";
import { renderWithClient } from "@/test/render";

describe("the UI in Turkish", () => {
  it("translates labels, categories, dates and money formatting", async () => {
    renderWithClient(
      <TransactionsView
        filters={{}}
        onFiltersChange={() => {}}
        onClearFilters={() => {}}
      />,
      { locale: "tr" },
    );
    const row = (await screen.findByText("Concert Ticket")).closest("tr")!;
    expect(row).toHaveTextContent("13 Kas 2026");
    expect(row).toHaveTextContent("Eğlence");
    expect(row).toHaveTextContent("−₺799,00");
    expect(screen.getByRole("columnheader", { name: "Tarih" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Tüm kategoriler" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Sayfalama" })).toHaveTextContent(
      "15 kayıttan 1–10 arası",
    );
  });

  it("shows states in words in Turkish too", async () => {
    renderWithClient(
      <BudgetsView month="2026-11" onMonthChange={() => {}} onMessage={() => {}} />,
      { locale: "tr" },
    );
    const list = await screen.findByRole("list", { name: "Bütçeler" });
    const rent = within(list)
      .getByRole("meter", { name: "Kira bütçe kullanımı" })
      .closest("li")!;
    expect(rent).toHaveTextContent("Limite ulaşıldı");
    expect(screen.getByRole("heading", { name: "Kasım 2026" })).toBeInTheDocument();
  });
});
