import { QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { makeQueryClient } from "@/lib/query/query-client";

/** Renders with a fresh QueryClient, so no test sees another test's cache. */
export function renderWithClient(ui: ReactElement, options?: RenderOptions) {
  const client = makeQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { user: userEvent.setup(), client, ...render(ui, { wrapper, ...options }) };
}
