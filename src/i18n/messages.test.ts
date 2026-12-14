import { describe, expect, it } from "vitest";
import { KNOWN_MESSAGES, translateMessage } from "./messages";

describe("translateMessage", () => {
  it("leaves English as it is", () => {
    expect(translateMessage("Enter a valid date", "en")).toBe("Enter a valid date");
  });

  it("has a different Turkish line for every known message", () => {
    for (const message of KNOWN_MESSAGES) {
      expect(translateMessage(message, "tr")).not.toBe(message);
    }
  });

  it.each([
    ["Pick a date after 14 Nov 2026", "14 Kas 2026 sonrasında bir tarih seçin"],
    ["The goal started on 1 May 2026", "Hedef 1 May 2026 tarihinde başladı"],
    ["Groceries already has a budget", "Market için zaten bir bütçe var"],
    ["Salary is an income category", "Maaş bir gelir kategorisi"],
    [
      "Line 3: A quoted field is never closed.",
      "Satır 3: Tırnakla açılan bir alan kapanmamış.",
    ],
    ["Unknown category “Pets”", "Bilinmeyen kategori “Pets”"],
  ])("translates %j with its value", (message, expected) => {
    expect(translateMessage(message, "tr")).toBe(expected);
  });

  it("shows an unknown message unchanged rather than inventing one", () => {
    expect(translateMessage("Something new", "tr")).toBe("Something new");
  });
});
