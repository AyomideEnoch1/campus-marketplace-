/**
 * Trending Campus Drops scoring & vendor-diversity selection engine.
 *
 * Ranks published, in-stock campus products using real engagement signals
 * (recent orders, wishlist saves, product views, verified ratings), recency
 * gravity so older listings naturally decay, active promo/admin featured boosts,
 * and a per-vendor cap so no single store monopolizes the trending rail.
 */

export interface TrendingSignals {
  viewsCount: number;
  recentOrdersCount: number;
  recentFavoritesCount: number;
  totalFavoritesCount: number;
  reviewCount: number;
  avgRating: number;
  hasActivePromo: boolean;
  price: number;
  comparePrice?: number | null;
  isFeatured: boolean;
  isTrustedSeller: boolean;
  hasImage: boolean;
  createdAt: Date | string;
}

export function computeTrendingScore(
  signals: TrendingSignals,
  now: Date = new Date()
): number {
  const createdTime = new Date(signals.createdAt).getTime();
  const ageMs = Number.isFinite(createdTime)
    ? Math.max(0, now.getTime() - createdTime)
    : 0;
  const ageDays = ageMs / (1000 * 60 * 60 * 24);

  const views = Math.max(0, signals.viewsCount || 0);
  const recentOrders = Math.max(0, signals.recentOrdersCount || 0);
  const recentSaves = Math.max(0, signals.recentFavoritesCount || 0);
  const olderSaves = Math.max(
    0,
    (signals.totalFavoritesCount || 0) - recentSaves
  );
  const reviews = Math.max(0, signals.reviewCount || 0);
  const avgRating = Math.max(0, signals.avgRating || 0);

  // 1. Core engagement points
  const orderPoints = recentOrders * 18;
  const savePoints = recentSaves * 6 + olderSaves * 2;
  // Logarithmic view scaling prevents one legacy high-view listing from dominating forever
  const viewPoints = Math.log1p(views) * 8;
  // Only reward ratings above neutral (2.5 stars)
  const ratingPoints =
    reviews > 0 ? Math.min(reviews, 10) * Math.max(avgRating - 2.5, 0) * 1.5 : 0;

  const rawEngagement = orderPoints + savePoints + viewPoints + ratingPoints;

  // 2. Freshness: gentle discovery boost for items < 7 days old + smooth time decay
  const newDropBoost = ageDays < 7 ? 8 * (1 - ageDays / 7) : 0;
  const recencyMultiplier = 1 / Math.pow(1 + ageDays / 10, 0.75);

  // 3. Merchandising & trust signals (applied outside steep decay so active promos/featured stay relevant)
  const hasCompareDiscount =
    typeof signals.comparePrice === "number" &&
    signals.comparePrice > 0 &&
    signals.comparePrice > signals.price &&
    (signals.comparePrice - signals.price) / signals.comparePrice >= 0.1;

  const promoBoost = signals.hasActivePromo ? 12 : hasCompareDiscount ? 4 : 0;
  const featuredBoost = signals.isFeatured ? 15 : 0;
  const trustedBoost = signals.isTrustedSeller ? 3 : 0;

  const baseScore =
    (rawEngagement + newDropBoost) * recencyMultiplier +
    promoBoost +
    featuredBoost +
    trustedBoost;

  // Downrank listings without photos so the visual rail stays compelling
  const finalScore = signals.hasImage ? baseScore : baseScore * 0.5;
  return Math.round(finalScore * 100) / 100;
}

export interface ScoredTrendingCandidate {
  id: string;
  vendorId?: string | null;
  vendor?: { id?: string | null } | null;
  viewsCount?: number;
  createdAt: Date | string;
  trendingScore: number;
}

/**
 * Sorts candidates by trendingScore descending and enforces vendor diversity
 * (at most `maxPerVendor` products per store in the primary pass), backfilling
 * from skipped items only if needed to reach `limit`.
 */
export function rankAndDiversifyTrending<T extends ScoredTrendingCandidate>(
  candidates: T[],
  limit = 10,
  maxPerVendor = 2
): T[] {
  const sorted = [...candidates].sort((a, b) => {
    if (b.trendingScore !== a.trendingScore) {
      return b.trendingScore - a.trendingScore;
    }
    const viewsDiff = (b.viewsCount || 0) - (a.viewsCount || 0);
    if (viewsDiff !== 0) return viewsDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const selected: T[] = [];
  const skipped: T[] = [];
  const vendorCounts = new Map<string, number>();

  for (const item of sorted) {
    if (selected.length >= limit) break;
    const vId = item.vendor?.id || item.vendorId || item.id;
    const count = vendorCounts.get(vId) || 0;
    if (count < maxPerVendor) {
      selected.push(item);
      vendorCounts.set(vId, count + 1);
    } else {
      skipped.push(item);
    }
  }

  if (selected.length < limit) {
    for (const item of skipped) {
      if (selected.length >= limit) break;
      selected.push(item);
    }
  }

  return selected;
}
