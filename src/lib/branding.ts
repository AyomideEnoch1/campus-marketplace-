export const DEFAULT_SITE_LOGO_URL = "/images/logo.png?v=2";
export const SITE_LOGO_SETTING_KEY = "site_logo_url";

/**
 * Returns a sanitized logo URL, falling back to the default static logo asset.
 */
export function resolveSiteLogoUrl(raw?: string | null): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return DEFAULT_SITE_LOGO_URL;
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return DEFAULT_SITE_LOGO_URL;
}
