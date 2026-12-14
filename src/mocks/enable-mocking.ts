/**
 * The mock API stands in for a backend until a real one exists, so it is on in
 * every environment (including Vercel) unless explicitly disabled at build time.
 */
export const isMockingEnabled = process.env.NEXT_PUBLIC_API_MOCKING !== "disabled";

let ready: Promise<void> | undefined;

/**
 * Starts the service worker once and returns the same promise to every caller,
 * so any request can wait for it. Resolves immediately on the server and when
 * mocking is disabled.
 */
export function enableMocking(): Promise<void> {
  if (!isMockingEnabled || typeof window === "undefined") return Promise.resolve();

  ready ??= import("./browser")
    .then(({ worker }) =>
      // Next.js assets, HMR and fonts are not API calls: let them through silently.
      worker.start({ onUnhandledFrame: "bypass", quiet: true }),
    )
    .then(() => undefined);

  return ready;
}
