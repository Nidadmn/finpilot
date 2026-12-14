import {
  ArrowLeftRight,
  ChartPie,
  LayoutDashboard,
  Repeat,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/en";

export type NavItem = { href: string; label: keyof Dictionary["nav"]; icon: LucideIcon };

/** One place to register a screen in the navigation. */
export const navItems: readonly NavItem[] = [
  { href: "/", label: "dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "transactions", icon: ArrowLeftRight },
  { href: "/budgets", label: "budgets", icon: ChartPie },
  { href: "/goals", label: "goals", icon: Target },
  { href: "/recurring", label: "recurring", icon: Repeat },
  { href: "/forecast", label: "forecast", icon: TrendingUp },
];
