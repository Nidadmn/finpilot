import { describe, expect, it } from "vitest";
import { seedTransactions } from "@/mocks/data/seed";
import { removeFromPage } from "./remove-from-page";

const page = {
  data: seedTransactions.slice(0, 3),
  meta: { page: 1, pageSize: 3, total: 15 },
};

describe("removeFromPage", () => {
  it("drops the row and lowers the total", () => {
    const next = removeFromPage(page, "txn_002");
    expect(next.data.map((t) => t.id)).toEqual(["txn_001", "txn_003"]);
    expect(next.meta).toEqual({ page: 1, pageSize: 3, total: 14 });
  });

  it("returns the very same object when the row is not on the page", () => {
    expect(removeFromPage(page, "txn_999")).toBe(page);
  });

  it("does not modify the original page", () => {
    removeFromPage(page, "txn_001");
    expect(page.data).toHaveLength(3);
    expect(page.meta.total).toBe(15);
  });
});
