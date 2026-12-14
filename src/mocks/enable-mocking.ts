import { isDemoMode } from "@/lib/session/app-mode";

let ready: Promise<void> | undefined;

/**
 * Service workers need a browser with support and a secure context (https or
 * localhost). Elsewhere (the server, jsdom, plain http) there is nothing to wait for.
 */
function canUseServiceWorker(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator
  );
}

/**
 * Starts the service worker once and returns the same promise to every caller,
 * so any request can wait for it. Resolves immediately outside demo mode,
 * or when the environment has no service worker support.
 */
export function enableMocking(): Promise<void> {
  // Signed-in users talk to the real server: no worker at all.
  if (!isDemoMode() || !canUseServiceWorker()) return Promise.resolve();

  ready ??= import("./browser")
    .then(({ worker }) =>
      // Next.js assets, HMR and fonts are not API calls: let them through silently.
      worker.start({ onUnhandledFrame: "bypass", quiet: true }),
    )
    .then(() => undefined);

  return ready;
}
