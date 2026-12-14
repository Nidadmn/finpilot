import { QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { I18nProvider } from "@/i18n/i18n-provider";
import { makeQueryClient } from "@/lib/query/query-client";

/**
 * Renders with a fresh QueryClient, so no test sees another test's cache,
 * in English unless a test asks for another language.
 */
export function renderWithClient(
  ui: ReactElement,
  { locale = "en", ...options }: RenderOptions & { locale?: Locale } = {},
) {
  const client = makeQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </I18nProvider>
  );
  return { user: userEvent.setup(), client, ...render(ui, { wrapper, ...options }) };
}
