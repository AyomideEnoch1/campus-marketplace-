import { NextResponse } from "next/server";
import { getCloudflareRequestContext } from "@/lib/cloudflare-env";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const cf = getCloudflareRequestContext();
  const hasD1 = Boolean(cf?.env?.DB);
  const hasHyperdrive = Boolean(cf?.env?.HYPERDRIVE?.connectionString);

  let counts: { campuses: number; users: number; vendors: number; products: number } | null = null;
  let prismaError: string | null = null;

  try {
    const [campuses, users, vendors, products] = await Promise.all([
      prisma.campus.count(),
      prisma.user.count(),
      prisma.vendorProfile.count(),
      prisma.product.count(),
    ]);
    counts = { campuses, users, vendors, products };
  } catch (err: any) {
    prismaError = err?.message || String(err);
  }

  return NextResponse.json({
    ok: counts !== null,
    provider: hasD1 ? "cloudflare-d1" : hasHyperdrive ? "hyperdrive-pg" : "node-default",
    hasCloudflareContext: Boolean(cf),
    hasD1,
    hasHyperdrive,
    counts,
    prismaError,
    durationMs: Date.now() - startedAt,
  });
}
