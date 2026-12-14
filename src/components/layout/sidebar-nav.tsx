"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/i18n/config";
import { useI18n } from "@/i18n/i18n-provider";
import { navItems } from "./nav-items";

function isActive(pathname: string, href: string): boolean {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { t, href } = useI18n();
  const pathname = stripLocale(usePathname());
  return (
    <nav aria-label={t.shell.mainNav}>
      <ul className="space-y-0.5">
        {navItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={href(item.href)}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-soft text-brand-soft-ink"
                    : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Icon
                  aria-hidden
                  className={`size-4.5 shrink-0 ${active ? "text-brand" : "text-ink-3 group-hover:text-ink-2"}`}
                  strokeWidth={2}
                />
                {t.nav[item.label]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
