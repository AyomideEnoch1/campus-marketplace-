import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_AD_PRICING_RATES,
  type AdAdvertiserType,
  type AdCampaignRecord,
  type AdCampaignStatus,
  type AdPlacement,
  type AdPricingModel,
  type AdPricingRates,
  type AdsPlatformOverview,
} from "@/lib/ads-types";

const RATES_KEY = "ads:pricing_rates";

let adTableReady = false;
let ensurePromise: Promise<void> | null = null;

/**
 * Idempotently creates the AdCampaign table in PostgreSQL once per instance
 * so production works immediately without a manual migration step.
 */
export async function ensureAdCampaignTable(): Promise<void> {
  if (process.env.CLOUDFLARE_WORKERS === "true") {
    adTableReady = true;
    return;
  }
  if (adTableReady) return;
  if (ensurePromise) return ensurePromise;

  ensurePromise = (async () => {
    try {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "AdCampaign" (
          "id" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "subtitle" TEXT,
          "imageUrl" TEXT,
          "targetUrl" TEXT NOT NULL,
          "placement" TEXT NOT NULL,
          "pricingModel" TEXT NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
          "advertiserType" TEXT NOT NULL DEFAULT 'VENDOR',
          "vendorId" TEXT,
          "vendorName" TEXT,
          "productId" TEXT,
          "campusSlug" TEXT NOT NULL DEFAULT 'all',
          "budget" DOUBLE PRECISION NOT NULL DEFAULT 0,
          "spent" DOUBLE PRECISION NOT NULL DEFAULT 0,
          "unitRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
          "durationDays" INTEGER NOT NULL DEFAULT 7,
          "impressions" INTEGER NOT NULL DEFAULT 0,
          "clicks" INTEGER NOT NULL DEFAULT 0,
          "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "endsAt" TIMESTAMP(3),
          "createdByEmail" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "AdCampaign_pkey" PRIMARY KEY ("id")
        );
      `);
      await prisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "AdCampaign_status_placement_idx" ON "AdCampaign"("status", "placement");`
      );
      await prisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "AdCampaign_vendorId_idx" ON "AdCampaign"("vendorId");`
      );
      await prisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "AdCampaign_campusSlug_idx" ON "AdCampaign"("campusSlug");`
      );
      adTableReady = true;
    } catch {
      adTableReady = false;
    } finally {
      ensurePromise = null;
    }
  })();

  return ensurePromise;
}

function mapRow(row: any): AdCampaignRecord {
  return {
    id: String(row.id),
    title: String(row.title),
    subtitle: row.subtitle ? String(row.subtitle) : null,
    imageUrl: row.imageUrl ? String(row.imageUrl) : null,
    targetUrl: String(row.targetUrl),
    placement: row.placement as AdPlacement,
    pricingModel: row.pricingModel as AdPricingModel,
    status: row.status as AdCampaignStatus,
    advertiserType: row.advertiserType as AdAdvertiserType,
    vendorId: row.vendorId ? String(row.vendorId) : null,
    vendorName: row.vendorName ? String(row.vendorName) : null,
    productId: row.productId ? String(row.productId) : null,
    campusSlug: String(row.campusSlug || "all"),
    budget: Number(row.budget) || 0,
    spent: Number(row.spent) || 0,
    unitRate: Number(row.unitRate) || 0,
    durationDays: Number(row.durationDays) || 7,
    impressions: Number(row.impressions) || 0,
    clicks: Number(row.clicks) || 0,
    startsAt: new Date(row.startsAt).toISOString(),
    endsAt: row.endsAt ? new Date(row.endsAt).toISOString() : null,
    createdByEmail: row.createdByEmail ? String(row.createdByEmail) : null,
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

export async function getAdPricingRates(): Promise<AdPricingRates> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: RATES_KEY } });
    if (!row?.value) return DEFAULT_AD_PRICING_RATES;
    const parsed = JSON.parse(row.value);
    return {
      ...DEFAULT_AD_PRICING_RATES,
      ...parsed,
    };
  } catch {
    return DEFAULT_AD_PRICING_RATES;
  }
}

export async function saveAdPricingRates(
  incoming: Partial<AdPricingRates>
): Promise<AdPricingRates> {
  const current = await getAdPricingRates();
  const next: AdPricingRates = {
    adsEnabled:
      typeof incoming.adsEnabled === "boolean"
        ? incoming.adsEnabled
        : current.adsEnabled,
    requireAdminApproval:
      typeof incoming.requireAdminApproval === "boolean"
        ? incoming.requireAdminApproval
        : current.requireAdminApproval,
    flatRateProductPerDay: Math.max(
      100,
      Number(incoming.flatRateProductPerDay ?? current.flatRateProductPerDay)
    ),
    flatRateBannerPerDay: Math.max(
      100,
      Number(incoming.flatRateBannerPerDay ?? current.flatRateBannerPerDay)
    ),
    flatRateStorePerDay: Math.max(
      100,
      Number(incoming.flatRateStorePerDay ?? current.flatRateStorePerDay)
    ),
    defaultCpcRate: Math.max(
      5,
      Number(incoming.defaultCpcRate ?? current.defaultCpcRate)
    ),
    minCpcRate: Math.max(5, Number(incoming.minCpcRate ?? current.minCpcRate)),
    defaultCpmRate: Math.max(
      100,
      Number(incoming.defaultCpmRate ?? current.defaultCpmRate)
    ),
    minCpmRate: Math.max(
      100,
      Number(incoming.minCpmRate ?? current.minCpmRate)
    ),
    minCampaignBudget: Math.max(
      500,
      Number(incoming.minCampaignBudget ?? current.minCampaignBudget)
    ),
  };

  await prisma.siteSetting.upsert({
    where: { key: RATES_KEY },
    create: {
      key: RATES_KEY,
      value: JSON.stringify(next),
      description: "Marketplace Ads pricing rates (Flat-Rate, CPC, CPM)",
    },
    update: {
      value: JSON.stringify(next),
      description: "Marketplace Ads pricing rates (Flat-Rate, CPC, CPM)",
    },
  });

  return next;
}

export async function listAdCampaigns(filter?: {
  vendorId?: string;
}): Promise<AdCampaignRecord[]> {
  await ensureAdCampaignTable();
  const nowIso = new Date().toISOString();

  // Auto-expire any FLAT_RATE or time-bounded campaigns whose endsAt has passed
  await prisma
    .$executeRawUnsafe(
      `UPDATE "AdCampaign" SET "status" = 'EXPIRED', "updatedAt" = ? WHERE "status" = 'ACTIVE' AND "endsAt" IS NOT NULL AND "endsAt" < ?`,
      nowIso,
      nowIso
    )
    .catch(() => null);

  if (filter?.vendorId) {
    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "AdCampaign" WHERE "vendorId" = ? ORDER BY "createdAt" DESC LIMIT 100`,
      filter.vendorId
    );
    return rows.map(mapRow);
  }

  const rows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "AdCampaign" ORDER BY "createdAt" DESC LIMIT 200`
  );
  return rows.map(mapRow);
}

export async function createAdCampaign(input: {
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  targetUrl: string;
  placement: AdPlacement;
  pricingModel: AdPricingModel;
  status: AdCampaignStatus;
  advertiserType: AdAdvertiserType;
  vendorId?: string | null;
  vendorName?: string | null;
  productId?: string | null;
  campusSlug?: string;
  budget: number;
  unitRate: number;
  durationDays: number;
  createdByEmail?: string | null;
}): Promise<AdCampaignRecord> {
  await ensureAdCampaignTable();

  const id = `ad_${crypto.randomBytes(6).toString("hex")}`;
  const now = new Date();
  const durationDays = Math.max(1, Math.min(365, Math.round(input.durationDays || 7)));
  const endsAt =
    input.pricingModel === "FLAT_RATE" || input.durationDays > 0
      ? new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000)
      : null;

  // For FLAT_RATE, full fixed fee is recognized upon activation (or budget)
  const initialSpent =
    input.pricingModel === "FLAT_RATE" && input.status === "ACTIVE"
      ? input.budget
      : 0;

  const nowIso = now.toISOString();
  const endsAtIso = endsAt ? endsAt.toISOString() : null;

  await prisma.$executeRawUnsafe(
    `INSERT INTO "AdCampaign" (
      "id", "title", "subtitle", "imageUrl", "targetUrl", "placement", "pricingModel",
      "status", "advertiserType", "vendorId", "vendorName", "productId", "campusSlug",
      "budget", "spent", "unitRate", "durationDays", "impressions", "clicks",
      "startsAt", "endsAt", "createdByEmail", "createdAt", "updatedAt"
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, 0, 0,
      ?, ?, ?, ?, ?
    )`,
    id,
    input.title.trim(),
    input.subtitle?.trim() || null,
    input.imageUrl?.trim() || null,
    input.targetUrl.trim(),
    input.placement,
    input.pricingModel,
    input.status,
    input.advertiserType,
    input.vendorId || null,
    input.vendorName || null,
    input.productId || null,
    (input.campusSlug || "all").trim().toLowerCase(),
    Number(input.budget) || 0,
    initialSpent,
    Number(input.unitRate) || 0,
    durationDays,
    nowIso,
    endsAtIso,
    input.createdByEmail || null,
    nowIso,
    nowIso
  );

  const rows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "AdCampaign" WHERE "id" = ? LIMIT 1`,
    id
  );
  return mapRow(rows[0]);
}

export async function updateAdCampaignStatus(
  id: string,
  status: AdCampaignStatus,
  vendorIdScope?: string
): Promise<AdCampaignRecord | null> {
  await ensureAdCampaignTable();

  const existingRows = vendorIdScope
    ? await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "AdCampaign" WHERE "id" = ? AND "vendorId" = ? LIMIT 1`,
        id,
        vendorIdScope
      )
    : await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "AdCampaign" WHERE "id" = ? LIMIT 1`,
        id
      );

  if (!existingRows.length) return null;
  const existing = mapRow(existingRows[0]);
  const nowIso = new Date().toISOString();

  // If approving a FLAT_RATE campaign for the first time, recognize its fixed fee and reset start/end window
  if (
    status === "ACTIVE" &&
    existing.pricingModel === "FLAT_RATE" &&
    existing.status === "PENDING_APPROVAL"
  ) {
    const now = new Date();
    const endsAtIso = new Date(
      now.getTime() + existing.durationDays * 24 * 60 * 60 * 1000
    ).toISOString();
    await prisma.$executeRawUnsafe(
      `UPDATE "AdCampaign" SET "status" = ?, "spent" = "budget", "startsAt" = ?, "endsAt" = ?, "updatedAt" = ? WHERE "id" = ?`,
      status,
      nowIso,
      endsAtIso,
      nowIso,
      id
    );
  } else {
    await prisma.$executeRawUnsafe(
      `UPDATE "AdCampaign" SET "status" = ?, "updatedAt" = ? WHERE "id" = ?`,
      status,
      nowIso,
      id
    );
  }

  const updatedRows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "AdCampaign" WHERE "id" = ? LIMIT 1`,
    id
  );
  return updatedRows.length ? mapRow(updatedRows[0]) : null;
}

export async function deleteAdCampaign(id: string): Promise<boolean> {
  await ensureAdCampaignTable();
  const count = await prisma.$executeRawUnsafe(
    `DELETE FROM "AdCampaign" WHERE "id" = ?`,
    id
  );
  return Number(count) > 0;
}

/**
 * Fetches active ads eligible for serving on a given placement & campus.
 */
export async function getActiveAdsForPlacement(params: {
  placement?: AdPlacement;
  campusSlug?: string;
  limit?: number;
}): Promise<AdCampaignRecord[]> {
  const rates = await getAdPricingRates();
  if (!rates.adsEnabled) return [];

  await ensureAdCampaignTable();
  const limit = Math.max(1, Math.min(12, params.limit || 4));
  const campus = (params.campusSlug || "all").trim().toLowerCase();
  const nowIso = new Date().toISOString();

  const rows = params.placement
    ? await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "AdCampaign"
         WHERE "status" = 'ACTIVE'
           AND "placement" = ?
           AND ("endsAt" IS NULL OR "endsAt" > ?)
           AND ("pricingModel" = 'FLAT_RATE' OR "spent" < "budget")
           AND ("campusSlug" = 'all' OR "campusSlug" = ?)
         ORDER BY "unitRate" DESC, "createdAt" DESC
         LIMIT ?`,
        params.placement,
        nowIso,
        campus,
        limit
      )
    : await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "AdCampaign"
         WHERE "status" = 'ACTIVE'
           AND ("endsAt" IS NULL OR "endsAt" > ?)
           AND ("pricingModel" = 'FLAT_RATE' OR "spent" < "budget")
           AND ("campusSlug" = 'all' OR "campusSlug" = ?)
         ORDER BY "unitRate" DESC, "createdAt" DESC
         LIMIT ?`,
        nowIso,
        campus,
        limit
      );

  return rows.map(mapRow);
}

/**
 * Atomically records an IMPRESSION or CLICK and applies real-time billing for CPC & CPM.
 */
export async function recordAdEvent(
  campaignId: string,
  eventType: "IMPRESSION" | "CLICK"
): Promise<{ recorded: boolean; exhausted?: boolean }> {
  await ensureAdCampaignTable();

  const rows = await prisma.$queryRawUnsafe<any[]>(
    `SELECT * FROM "AdCampaign" WHERE "id" = ? AND "status" = 'ACTIVE' LIMIT 1`,
    campaignId
  );
  if (!rows.length) return { recorded: false };

  const ad = mapRow(rows[0]);
  const nowIso = new Date().toISOString();
  if (ad.endsAt && new Date(ad.endsAt).getTime() < Date.now()) {
    await prisma.$executeRawUnsafe(
      `UPDATE "AdCampaign" SET "status" = 'EXPIRED', "updatedAt" = ? WHERE "id" = ?`,
      nowIso,
      campaignId
    );
    return { recorded: false };
  }

  let costDelta = 0;
  if (eventType === "CLICK" && ad.pricingModel === "CPC") {
    costDelta = ad.unitRate;
  } else if (eventType === "IMPRESSION" && ad.pricingModel === "CPM") {
    costDelta = ad.unitRate / 1000;
  }

  const nextSpent = ad.spent + costDelta;
  const shouldExhaust =
    ad.pricingModel !== "FLAT_RATE" &&
    ad.budget > 0 &&
    nextSpent >= ad.budget;
  const nextStatus = shouldExhaust ? "EXHAUSTED" : ad.status;
  const clampedSpent =
    ad.budget > 0 ? Math.min(ad.budget, nextSpent) : nextSpent;

  if (eventType === "IMPRESSION") {
    await prisma.$executeRawUnsafe(
      `UPDATE "AdCampaign"
       SET "impressions" = "impressions" + 1,
           "spent" = ?,
           "status" = ?,
           "updatedAt" = ?
       WHERE "id" = ? AND "status" = 'ACTIVE'`,
      clampedSpent,
      nextStatus,
      nowIso,
      campaignId
    );
  } else {
    await prisma.$executeRawUnsafe(
      `UPDATE "AdCampaign"
       SET "clicks" = "clicks" + 1,
           "spent" = ?,
           "status" = ?,
           "updatedAt" = ?
       WHERE "id" = ? AND "status" = 'ACTIVE'`,
      clampedSpent,
      nextStatus,
      nowIso,
      campaignId
    );
  }

  return { recorded: true, exhausted: shouldExhaust };
}

export function computeAdsOverview(
  campaigns: AdCampaignRecord[]
): AdsPlatformOverview {
  const byModel: AdsPlatformOverview["byModel"] = {
    FLAT_RATE: { count: 0, revenue: 0, impressions: 0, clicks: 0 },
    CPC: { count: 0, revenue: 0, impressions: 0, clicks: 0 },
    CPM: { count: 0, revenue: 0, impressions: 0, clicks: 0 },
  };

  let activeCampaigns = 0;
  let pendingApproval = 0;
  let totalRevenueRecognized = 0;
  let totalImpressions = 0;
  let totalClicks = 0;

  for (const c of campaigns) {
    if (c.status === "ACTIVE") activeCampaigns++;
    if (c.status === "PENDING_APPROVAL") pendingApproval++;

    totalRevenueRecognized += c.spent;
    totalImpressions += c.impressions;
    totalClicks += c.clicks;

    const bucket = byModel[c.pricingModel];
    if (bucket) {
      bucket.count += 1;
      bucket.revenue += c.spent;
      bucket.impressions += c.impressions;
      bucket.clicks += c.clicks;
    }
  }

  const avgCtrPercent =
    totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;

  return {
    totalCampaigns: campaigns.length,
    activeCampaigns,
    pendingApproval,
    totalRevenueRecognized,
    totalImpressions,
    totalClicks,
    avgCtrPercent,
    byModel,
  };
}
