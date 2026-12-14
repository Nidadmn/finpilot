import { getFormat } from "@/lib/finance/format";
import { tr as trDictionary } from "./dictionaries/tr";
import type { Locale } from "./config";

/*
 * Validation rules and the API speak English: one canonical message, the
 * same in logs, tests and responses. The UI translates on display. Messages
 * with a value (a date, a name) are matched by pattern; anything unknown is
 * shown as it came, so a missing entry degrades to English, never to a key.
 */

const EXACT_TR: Record<string, string> = {
  // Fields
  "Enter a valid date": "Geçerli bir tarih girin",
  "Enter an amount like 250.50": "250,50 gibi bir tutar girin",
  "Amount must be greater than zero": "Tutar sıfırdan büyük olmalı",
  "Amount must be a whole number of kuruş": "Tutar tam sayı kuruş olmalı",
  "Balance must be a whole number of kuruş": "Bakiye tam sayı kuruş olmalı",
  "Enter a month like 2026-11": "2026-11 gibi bir ay girin",
  "Enter a whole number": "Tam sayı girin",
  "Enter at least 1": "En az 1 girin",
  "Enter 52 or less": "En fazla 52 girin",
  "Select a category": "Bir kategori seçin",
  "Title is required": "Başlık gerekli",
  "Title is too long": "Başlık çok uzun",
  "Name is required": "Ad gerekli",
  "Name is too long": "Ad çok uzun",
  "Note is too long": "Not çok uzun",
  "Choose 30, 60 or 90 days": "30, 60 ya da 90 gün seçin",
  "Start date must not be after end date": "Başlangıç tarihi bitişten sonra olamaz",
  // Rules
  "Category does not exist": "Kategori bulunamadı",
  "Category not found": "Kategori bulunamadı",
  "Account not found": "Hesap bulunamadı",
  "Budgets are for expense categories": "Bütçe yalnızca gider kategorileri için kurulur",
  "Pick an income category": "Bir gelir kategorisi seçin",
  "Pick an expense category": "Bir gider kategorisi seçin",
  "End date must be on or after the start": "Bitiş tarihi başlangıçtan önce olamaz",
  "The date can't be in the future": "Tarih ileri bir gün olamaz",
  "This payment has ended": "Bu ödemenin süresi bitti",
  // CSV
  "Use a date like 2026-11-12": "2026-11-12 gibi bir tarih kullanın",
  "Use INCOME or EXPENSE": "INCOME ya da EXPENSE kullanın",
  "Use a positive amount like 1250.50": "1250.50 gibi pozitif bir tutar kullanın",
  "Category is required": "Kategori gerekli",
  "Title is too long (80 characters at most)": "Başlık çok uzun (en fazla 80 karakter)",
  "Note is too long (200 characters at most)": "Not çok uzun (en fazla 200 karakter)",
  "The file is empty.": "Dosya boş.",
  "The file has a header but no transactions.":
    "Dosyada başlık satırı var ama işlem yok.",
  "Unexpected quote in the middle of a field": "Bir alanın ortasında beklenmeyen tırnak",
  "Unexpected text after a closing quote": "Kapanış tırnağından sonra beklenmeyen metin",
  "A quoted field is never closed": "Tırnakla açılan bir alan kapanmamış",
};

const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "14 Nov 2026" (how the rules write dates) -> "14 Kas 2026". */
function trDate(text: string): string {
  const match = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(text);
  const month = match ? EN_MONTHS.indexOf(match[2] ?? "") : -1;
  if (!match || month < 0) return text;
  const iso = `${match[3]}-${String(month + 1).padStart(2, "0")}-${match[1]?.padStart(2, "0")}`;
  return getFormat("tr").date(iso as Parameters<ReturnType<typeof getFormat>["date"]>[0]);
}

/** A category name the rules wrote in English, shown in Turkish when it is a known one. */
function trCategory(name: string): string {
  const entry = Object.entries(EN_CATEGORY_NAMES).find(([, en]) => en === name);
  return entry ? (trDictionary.categories[entry[0]] ?? name) : name;
}

const EN_CATEGORY_NAMES: Record<string, string> = {
  salary: "Salary",
  freelance: "Freelance",
  food: "Groceries",
  restaurants: "Restaurants",
  transport: "Transport",
  rent: "Rent",
  entertainment: "Entertainment",
};

const PATTERNS_TR: [RegExp, (...groups: string[]) => string][] = [
  [/^Pick a date after (.+)$/, (date) => `${trDate(date)} sonrasında bir tarih seçin`],
  [/^The goal started on (.+)$/, (date) => `Hedef ${trDate(date)} tarihinde başladı`],
  [/^Not due until (.+)$/, (date) => `${trDate(date)} tarihine kadar ödemesi yok`],
  [
    /^(.+) already has a budget$/,
    (name) => `${trCategory(name)} için zaten bir bütçe var`,
  ],
  [/^Unknown category “(.+)”$/, (name) => `Bilinmeyen kategori “${name}”`],
  [/^(.+) is an income category$/, (name) => `${trCategory(name)} bir gelir kategorisi`],
  [/^(.+) is an expense category$/, (name) => `${trCategory(name)} bir gider kategorisi`],
  [
    /^Line (\d+): (.+)\.$/,
    (line, rest) => `Satır ${line}: ${translateMessage(rest ?? "", "tr")}.`,
  ],
  [
    /^Import at most (\d+) transactions at a time\.$/,
    (max) => `Tek seferde en fazla ${max} işlem içe aktarılabilir.`,
  ],
  [
    /^Missing columns?: (.+)\. Expected (.+)\.$/,
    (missing, expected) => `Eksik sütun: ${missing}. Beklenen sütunlar: ${expected}.`,
  ],
];

/** Shows a rule or API message in the UI language. */
export function translateMessage(message: string, locale: Locale): string {
  if (locale === "en") return message;
  const exact = EXACT_TR[message];
  if (exact) return exact;
  for (const [pattern, render] of PATTERNS_TR) {
    const match = pattern.exec(message);
    if (match) return render(...match.slice(1).map((g) => g ?? ""));
  }
  return message;
}

/** Exposed for a test that every known English message has a Turkish line. */
export const KNOWN_MESSAGES = Object.keys(EXACT_TR);
