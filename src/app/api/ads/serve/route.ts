import { NextResponse } from "next/server";
import { getActiveAdsForPlacement } from "@/lib/ads-db";
import type { AdPlacement } from "@/lib/ads-types";

export const dynamic = "force-dynamic";

const VALID_PLACEMENTS = new Set<AdPlacement>([
  "SPONSORED_PRODUCT",
  "BANNER_HERO",
  "FEATURED_STORE",
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawPlacement = searchParams.get("placement") as AdPlacement | null;
    const placement =
      rawPlacement && VALID_PLACEMENTS.has(rawPlacement)
        ? rawPlacement
        : undefined;
    const campusSlug = searchParams.get("campus") || "all";
    const limit = Math.min(12, Math.max(1, Number(searchParams.get("limit")) || 4));

    const ads = await getActiveAdsForPlacement({
      placement,
      campusSlug,
      limit,
    });

    return NextResponse.json(
      { ads },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch {
    return NextResponse.json({ ads: [] });
  }
}
