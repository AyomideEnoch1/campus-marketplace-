export type AdPricingModel = "FLAT_RATE" | "CPC" | "CPM";

export type AdPlacement =
  | "SPONSORED_PRODUCT"
  | "BANNER_HERO"
  | "FEATURED_STORE";

export type AdCampaignStatus =
  | "PENDING_APPROVAL"
  | "ACTIVE"
  | "PAUSED"
  | "EXHAUSTED"
  | "EXPIRED"
  | "REJECTED";

export type AdAdvertiserType = "VENDOR" | "ADMIN_EXTERNAL";

export interface AdPricingRates {
  adsEnabled: boolean;
  requireAdminApproval: boolean;
  // Flat-Rate (₦ per day)
  flatRateProductPerDay: number;
  flatRateBannerPerDay: number;
  flatRateStorePerDay: number;
  // CPC (₦ per verified click)
  defaultCpcRate: number;
  minCpcRate: number;
  // CPM (₦ per 1,000 verified impressions)
  defaultCpmRate: number;
  minCpmRate: number;
  // Minimum campaign budget for CPC / CPM
  minCampaignBudget: number;
}

export interface AdCampaignRecord {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  targetUrl: string;
  placement: AdPlacement;
  pricingModel: AdPricingModel;
  status: AdCampaignStatus;
  advertiserType: AdAdvertiserType;
  vendorId: string | null;
  vendorName: string | null;
  productId: string | null;
  campusSlug: string; // "all" or specific campus slug
  budget: number; // Total budget (NGN) — for FLAT_RATE this equals total fixed fee
  spent: number; // Amount spent so far (NGN)
  unitRate: number; // FLAT_RATE: ₦/day | CPC: ₦/click | CPM: ₦/1,000 impressions
  durationDays: number; // Used by FLAT_RATE (optional max duration for CPC/CPM)
  impressions: number;
  clicks: number;
  startsAt: string;
  endsAt: string | null;
  createdByEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdsPlatformOverview {
  totalCampaigns: number;
  activeCampaigns: number;
  pendingApproval: number;
  totalRevenueRecognized: number;
  totalImpressions: number;
  totalClicks: number;
  avgCtrPercent: number;
  byModel: {
    FLAT_RATE: { count: number; revenue: number; impressions: number; clicks: number };
    CPC: { count: number; revenue: number; impressions: number; clicks: number };
    CPM: { count: number; revenue: number; impressions: number; clicks: number };
  };
}

export const DEFAULT_AD_PRICING_RATES: AdPricingRates = {
  adsEnabled: true,
  requireAdminApproval: true,
  flatRateProductPerDay: 1500,
  flatRateBannerPerDay: 3500,
  flatRateStorePerDay: 2500,
  defaultCpcRate: 50,
  minCpcRate: 25,
  defaultCpmRate: 1200,
  minCpmRate: 600,
  minCampaignBudget: 3000,
};
