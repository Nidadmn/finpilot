// @ts-check
// Plain JavaScript so next.config.ts, the migration script and the server all share it.

const SUFFIXES = ["DATABASE_URL", "POSTGRES_URL"];

/**
 * The Postgres connection string, whatever name the hosting integration gave it.
 *
 * Vercel's Neon integration writes DATABASE_URL, but with a custom prefix it writes
 * names like STORAGE_DATABASE_URL or STORAGE_POSTGRES_URL instead. Pooled URLs are
 * preferred; the *_UNPOOLED / *_NON_POOLING variants are ignored.
 *
 * @param {Record<string, string | undefined>} env
 * @returns {{ name: string, url: string } | undefined}
 */
export function findDatabaseUrl(env) {
  for (const name of SUFFIXES) {
    const url = env[name]?.trim();
    if (url) return { name, url };
  }
  for (const suffix of SUFFIXES) {
    const name = Object.keys(env)
      .filter((key) => key.endsWith(`_${suffix}`) && env[key]?.trim())
      .sort()[0];
    if (name) return { name, url: /** @type {string} */ (env[name]).trim() };
  }
  return undefined;
}
