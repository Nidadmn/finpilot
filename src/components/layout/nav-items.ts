export type NavItem = { href: string; label: string };

/** One place to register a screen in the sidebar. */
export const navItems: readonly NavItem[] = [
  { href: "/", label: "Dashboard" },
  { href: "/transactions", label: "Transactions" },
  { href: "/budgets", label: "Budgets" },
  { href: "/goals", label: "Goals" },
  { href: "/recurring", label: "Recurring" },
  { href: "/forecast", label: "Forecast" },
];
