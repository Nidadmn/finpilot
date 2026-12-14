import { describe, expect, it } from "vitest";
import { transactionKeys } from "./transaction-keys";

describe("transactionKeys", () => {
  it("builds every list key under the lists and all prefixes", () => {
    const key = transactionKeys.list({ type: "INCOME", page: 2 });
    expect(key.slice(0, 2)).toEqual(transactionKeys.lists());
    expect(key.slice(0, 1)).toEqual(transactionKeys.all);
  });

  it("treats unset filters as absent, so they share one cache entry", () => {
    expect(transactionKeys.list({ type: undefined, search: undefined })).toEqual(
      transactionKeys.list({}),
    );
    expect(transactionKeys.list()).toEqual(transactionKeys.list({}));
  });

  it("gives different filters different keys", () => {
    expect(transactionKeys.list({ page: 1 })).not.toEqual(
      transactionKeys.list({ page: 2 }),
    );
  });
});
