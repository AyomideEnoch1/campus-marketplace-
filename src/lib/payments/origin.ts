import type { NextRequest } from "next/server";

const ALLOWED_PAYMENT_HOSTS = new Set([
  "ojacampusmarketsquare.com",
  "www.ojacampusmarketsquare.com",
  "xn--j-sfa590u.com",
  "www.xn--j-sfa590u.com",
  "campus.xn--j-sfa590u.com",
  "localhost:3000",
  "127.0.0.1:3000",
]);

/**
 * Resolves the active verified origin for Flutterwave payment redirect_url & logo.
 * Keeps buyers on whichever official domain they checked out from
 * (e.g. www.ojacampusmarketsquare.com or www.xn--j-sfa590u.com) so session cookies
 * and cart state remain intact on return.
 */
export function resolvePaymentAppUrl(req: NextRequest): string {
  const rawHost =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "";
  const host = rawHost.split(",")[0].trim().toLowerCase();

  if (host && ALLOWED_PAYMENT_HOSTS.has(host)) {
    const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
    const proto = isLocal
      ? "http"
      : req.headers.get("x-forwarded-proto")?.split(",")[0].trim() || "https";
    return `${proto}://${host}`;
  }

  return (
    process.env.NEXT_PUBLIC_APP_URL || "https://www.ojacampusmarketsquare.com"
  ).replace(/\/$/, "");
}
