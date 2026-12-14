import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

export default nextConfig;
