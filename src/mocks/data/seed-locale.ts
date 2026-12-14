import type { Goal } from "@/features/goals/schemas/goal.schema";
import type { Recurring } from "@/features/recurring/schemas/recurring.schema";
import type { Transaction } from "@/features/transactions/schemas/transaction.schema";

/**
 * The demo is seeded in the visitor's language: titles are user data, so a
 * Turkish visitor starts with Turkish titles. Switching language later does
 * not rewrite stored data, exactly as it would not in a real account; "Reset
 * demo data" seeds again in the current language.
 */
export type DemoLocale = "tr" | "en";

const TR_TITLES: Record<string, string> = {
  "Monthly Salary": "Aylık maaş",
  "Rent payment": "Kira ödemesi",
  "Grocery Shopping": "Market alışverişi",
  "Metro Card Top-up": "Metro kartı yükleme",
  "Dinner with Friends": "Arkadaşlarla akşam yemeği",
  Cinema: "Sinema",
  "Freelance Project": "Serbest proje",
  "Weekend Brunch": "Hafta sonu kahvaltısı",
  "Concert Ticket": "Konser bileti",
  Rent: "Kira",
  "Streaming subscription": "Dijital yayın aboneliği",
  "Metro card top-up": "Metro kartı yükleme",
  "Website hosting": "Web sitesi barındırma",
  "Online course": "Çevrim içi kurs",
  "Emergency fund": "Acil durum fonu",
  "Summer holiday": "Yaz tatili",
  "New laptop": "Yeni dizüstü bilgisayar",
  "Wedding gift": "Düğün hediyesi",
};

const tr = (text: string) => TR_TITLES[text] ?? text;

/** The language the page is in. Tests (no document) use English. */
export function demoLocale(): DemoLocale {
  if (typeof document === "undefined") return "en";
  return document.documentElement.lang === "tr" ? "tr" : "en";
}

export function localizeTransactions(
  list: Transaction[],
  locale: DemoLocale,
): Transaction[] {
  return locale === "en" ? list : list.map((t) => ({ ...t, title: tr(t.title) }));
}

export function localizeGoals(list: Goal[], locale: DemoLocale): Goal[] {
  return locale === "en" ? list : list.map((g) => ({ ...g, name: tr(g.name) }));
}

export function localizeRecurring(list: Recurring[], locale: DemoLocale): Recurring[] {
  return locale === "en" ? list : list.map((r) => ({ ...r, title: tr(r.title) }));
}
