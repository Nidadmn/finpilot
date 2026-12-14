/**
 * The mock API stands in for a backend until a real one exists, so it is on in
 * every environment (including Vercel) unless explicitly disabled at build time.
 */
export const isMockingEnabled = process.env.NEXT_PUBLIC_API_MOCKING !== "disabled";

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
 * so any request can wait for it. Resolves immediately when mocking is disabled
 * or the environment has no service worker support.
 */
export function enableMocking(): Promise<void> {
  if (!isMockingEnabled || !canUseServiceWorker()) return Promise.resolve();

  ready ??= import("./browser")
    .then(({ worker }) =>
      // Next.js assets, HMR and fonts are not API calls: let them through silently.
      worker.start({ onUnhandledFrame: "bypass", quiet: true }),
    )
    .then(() => undefined);

  return ready;
}
