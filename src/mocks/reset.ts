import { DEMO_STORAGE_PREFIX } from "./collection";

/** Drops every stored demo change and reloads, so the seed is built again. */
export function resetDemoData(): void {
  for (const key of Object.keys(window.localStorage)) {
    if (key.startsWith(DEMO_STORAGE_PREFIX)) window.localStorage.removeItem(key);
  }
  window.location.reload();
}
