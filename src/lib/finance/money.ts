/** Money is stored as integer minor units (kuruş for TRY). 12550 = 125,50 TL. */
export type Money = number;

export class MoneyError extends Error {}

function assertSafe(value: number): Money {
  if (!Number.isSafeInteger(value)) {
    throw new MoneyError(`Invalid money value: ${value}`);
  }
  return value;
}

export function addMoney(a: Money, b: Money): Money {
  return assertSafe(a + b);
}

export function subtractMoney(a: Money, b: Money): Money {
  return assertSafe(a - b);
}

/**
 * Parses user input like "250.50", "250,50" or "1250" into minor units.
 * Deliberately avoids parseFloat(value) * 100, which gives float errors
 * (for example 1.005 * 100 = 100.49999...).
 */
export function parseMoney(input: string): Money {
  const normalized = input.trim().replace(",", ".");

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new MoneyError(`Cannot parse money: "${input}"`);
  }

  const [whole = "0", fraction = ""] = normalized.split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return assertSafe(minor);
}
