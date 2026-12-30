import { prisma } from "@/lib/prisma";

let ensureColumnPromise: Promise<void> | null = null;

/**
 * Ensures the `websiteUrl` column exists on `VendorProfile` in PostgreSQL
 * without requiring a manual `prisma db push` during Vercel builds.
 */
export async function ensureVendorWebsiteColumn(): Promise<void> {
  // In Cloudflare D1, `websiteUrl` is part of the schema DDL (`prisma/schema.d1.prisma`).
  if (process.env.CLOUDFLARE_WORKERS === "true") return;
  if (!ensureColumnPromise) {
    ensureColumnPromise = prisma
      .$executeRawUnsafe(
        `ALTER TABLE "VendorProfile" ADD COLUMN IF NOT EXISTS "websiteUrl" TEXT`
      )
      .then(() => undefined)
      .catch((err) => {
        ensureColumnPromise = null;
        throw err;
      });
  }
  return ensureColumnPromise;
}

/**
 * Validates and normalizes a vendor's personal website URL.
 * Allows empty/null to clear the field. Strictly restricts to http/https.
 */
export function validateAndNormalizeWebsiteUrl(
  raw: string | null | undefined
): { valid: true; url: string | null } | { valid: false; error: string } {
  if (raw == null) return { valid: true, url: null };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, url: null };

  if (trimmed.length > 250) {
    return { valid: false, error: "Website URL must be 250 characters or fewer" };
  }

  // Reject dangerous schemes explicitly even before prepending https://
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return { valid: false, error: "Please enter a valid http:// or https:// website URL" };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, error: "Website URL must use http:// or https://" };
    }
    if (
      !parsed.hostname ||
      !parsed.hostname.includes(".") ||
      parsed.hostname.startsWith(".") ||
      parsed.hostname.endsWith(".")
    ) {
      return { valid: false, error: "Please enter a valid domain name (e.g. https://yourbrand.com)" };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: "Please enter a valid website URL (e.g. https://yourbrand.com)" };
  }
}

/**
 * Formats a full URL into a clean, readable label (e.g. "yourbrand.com").
 */
export function formatWebsiteDisplay(url: string): string {
  return url
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
}

export async function getVendorWebsiteUrl(
  vendorId: string
): Promise<string | null> {
  if (!vendorId) return null;
  try {
    await ensureVendorWebsiteColumn();
    const rows = await prisma.$queryRaw<Array<{ websiteUrl: string | null }>>`
      SELECT "websiteUrl" FROM "VendorProfile" WHERE "id" = ${vendorId} LIMIT 1
    `;
    return rows[0]?.websiteUrl || null;
  } catch (err) {
    console.error("[vendor-website] Failed to read websiteUrl:", err);
    return null;
  }
}

export async function getVendorWebsiteUrls(
  vendorIds: string[]
): Promise<Map<string, string | null>> {
  const map = new Map<string, string | null>();
  if (!vendorIds.length) return map;

  try {
    await ensureVendorWebsiteColumn();
    const placeholders = vendorIds.map(() => "?").join(", ");
    const rows = await prisma.$queryRawUnsafe<
      Array<{ id: string; websiteUrl: string | null }>
    >(
      `SELECT "id", "websiteUrl" FROM "VendorProfile" WHERE "id" IN (${placeholders})`,
      ...vendorIds
    );
    for (const row of rows) {
      map.set(row.id, row.websiteUrl || null);
    }
  } catch (err) {
    console.error("[vendor-website] Failed to batch read websiteUrls:", err);
  }
  return map;
}

export async function setVendorWebsiteUrl(
  vendorId: string,
  websiteUrl: string | null
): Promise<void> {
  await ensureVendorWebsiteColumn();
  const nowIso = new Date().toISOString();
  await prisma.$executeRaw`
    UPDATE "VendorProfile"
    SET "websiteUrl" = ${websiteUrl}, "updatedAt" = ${nowIso}
    WHERE "id" = ${vendorId}
  `;
}
