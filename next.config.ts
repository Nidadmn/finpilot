import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

/**
 * A production build without a database has nowhere to keep accounts, so the
 * site becomes a demo for everyone instead of offering a sign-up that fails.
 * Adding DATABASE_URL and building again turns accounts on; nothing else changes.
 */
function demoOnly(phase: string): boolean {
  return (
    phase === PHASE_PRODUCTION_BUILD &&
    !process.env.DATABASE_URL &&
    process.env.NEXT_PUBLIC_API_MOCKING !== "disabled"
  );
}

export default function config(phase: string): NextConfig {
  return {
    env: { FINPILOT_DEMO_ONLY: demoOnly(phase) ? "true" : "false" },
    // PGlite (the local database) ships WebAssembly files: load it as a plain package.
    serverExternalPackages: ["@electric-sql/pglite"],
    cacheComponents: true,
    partialPrefetching: true,
    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };
}
