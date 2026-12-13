/**
 * Centralized Data Mode Configuration (Server-Side Only)
 *
 * Toggle between fictional mock JSON data (`true`) and live database data (`false`):
 * 1. Set `DEFAULT_USE_MOCK_DATA` below to `true` or `false`, OR
 * 2. Set `USE_MOCK_DATA="true"` / `"false"` in your local `.env` / `.env.local`
 *    (environment variable takes precedence when explicitly set in non-production).
 *
 * Production Safety:
 * Mock mode is unconditionally disabled whenever `NODE_ENV === "production"` or
 * `VERCEL_ENV === "production"`. Production always uses live database data.
 */

const DEFAULT_USE_MOCK_DATA = false;

function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production"
  );
}

function resolveMockDataFlag(): boolean {
  if (typeof window !== "undefined") {
    throw new Error(
      "Data mode configuration (src/config/data-mode.ts) is server-only and must not be imported in client components."
    );
  }

  if (isProductionRuntime()) {
    return false;
  }

  const envValue = process.env.USE_MOCK_DATA?.trim().toLowerCase();
  if (envValue === "true" || envValue === "1") {
    return true;
  }
  if (envValue === "false" || envValue === "0") {
    return false;
  }

  return DEFAULT_USE_MOCK_DATA;
}

/**
 * Simple centralized boolean controlling Mock Data Mode (`true` = mock JSON, `false` = live Prisma DB).
 * Guaranteed `false` in production.
 */
export const USE_MOCK_DATA: boolean = resolveMockDataFlag();

/**
 * Runtime check for Mock Data Mode.
 * Re-evaluates production/env guards safely on the server.
 */
export function isMockDataMode(): boolean {
  return resolveMockDataFlag();
}

/**
 * Returns the current resolved data mode label for server diagnostics.
 */
export function getDataMode(): "mock" | "live" {
  return isMockDataMode() ? "mock" : "live";
}
