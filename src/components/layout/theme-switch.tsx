"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";
import { THEMES, type Theme } from "@/lib/theme/theme";
import { useTheme } from "@/lib/theme/use-theme";

const icons = { light: Sun, dark: Moon, system: Monitor } satisfies Record<
  Theme,
  unknown
>;

/** Light / Dark / System as one segmented control; the choice is remembered. */
export function ThemeSwitch() {
  const { t } = useI18n();
  const [theme, setTheme] = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label={t.theme.label}
      className="flex items-center rounded-lg border border-line bg-surface p-0.5 shadow-card"
    >
      {THEMES.map((option) => {
        const Icon = icons[option];
        const checked = theme === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={t.theme[option]}
            title={t.theme[option]}
            onClick={() => setTheme(option)}
            className={`grid size-7 place-items-center rounded-md transition-colors ${
              checked ? "bg-surface-3 text-ink" : "text-ink-3 hover:text-ink"
            }`}
          >
            <Icon aria-hidden className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
