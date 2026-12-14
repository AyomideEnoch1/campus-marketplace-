"use client";

import * as React from "react";
import {
  CheckCircle2,
  Eye,
  Megaphone,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  Trash2,
  Wallet,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatNGN } from "@/lib/utils";
import type {
  AdCampaignRecord,
  AdPlacement,
  AdPricingModel,
  AdPricingRates,
  AdsPlatformOverview,
} from "@/lib/ads-types";

type AdminAdsTab = "campaigns" | "rates";

const MODEL_LABELS: Record<AdPricingModel, string> = {
  FLAT_RATE: "Flat-Rate (Fixed Duration)",
  CPC: "CPC (Cost Per Click)",
  CPM: "CPM (Per 1,000 Views)",
};

const PLACEMENT_LABELS: Record<AdPlacement, string> = {
  SPONSORED_PRODUCT: "Sponsored Product",
  BANNER_HERO: "Banner Slot",
  FEATURED_STORE: "Featured Store",
};

export function AdminAdsManager() {
  const [campaigns, setCampaigns] = React.useState<AdCampaignRecord[]>([]);
  const [rates, setRates] = React.useState<AdPricingRates | null>(null);
  const [overview, setOverview] = React.useState<AdsPlatformOverview | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [tab, setTab] = React.useState<AdminAdsTab>("campaigns");
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [newAd, setNewAd] = React.useState({
    title: "",
    subtitle: "",
    imageUrl: "",
    targetUrl: "/shop",
    vendorName: "Sponsored Partner",
    placement: "BANNER_HERO" as AdPlacement,
    pricingModel: "FLAT_RATE" as AdPricingModel,
    campusSlug: "all",
    durationDays: 7,
    budget: 10000,
    unitRate: 0,
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ads", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load ads");
      setCampaigns(json.campaigns || []);
      setRates(json.rates);
      setOverview(json.overview);
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const callAdminAds = async (payload: Record<string, unknown>, msg: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed");
      setFeedback({ type: "success", text: msg });
      await loadData();
      return true;
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
      return false;
    } finally {
      setSaving(false);
    }
  };

  if (loading || !rates || !overview) {
    return (
      <div className="space-y-6">
        <div className="h-20 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse"
            />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Ads &amp; Pricing Models
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Manage Flat-Rate, CPC (Cost Per Click), and CPM (Per 1,000 Impressions) campaigns and rates.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={loadData}
          disabled={saving}
          className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white text-xs gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === "success"
              ? "bg-emerald-950/50 border-emerald-800/70 text-emerald-300"
              : "bg-rose-950/50 border-rose-800/70 text-rose-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Recognized Ad Revenue
            </span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {formatNGN(overview.totalRevenueRecognized)}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Across Flat-Rate, CPC &amp; CPM
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Active Campaigns
            </span>
            <Megaphone className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {overview.activeCampaigns}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            {overview.pendingApproval} pending approval
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Verified Impressions
            </span>
            <Eye className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {overview.totalImpressions.toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Bot-filtered human views
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Verified Clicks
            </span>
            <MousePointerClick className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {overview.totalClicks.toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            Avg CTR: {overview.avgCtrPercent.toFixed(2)}%
          </p>
        </div>
      </div>

      {/* 3-Pricing-Model Revenue Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        {(["FLAT_RATE", "CPC", "CPM"] as AdPricingModel[]).map((model) => {
          const stats = overview.byModel[model];
          return (
            <div
              key={model}
              className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  {MODEL_LABELS[model]}
                </p>
                <p className="text-lg font-extrabold text-white mt-1 tabular-nums">
                  {formatNGN(stats.revenue)}
                </p>
                <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
                  {stats.count} campaigns &middot; {stats.impressions.toLocaleString()} views &middot;{" "}
                  {stats.clicks.toLocaleString()} clicks
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-800">
        <button
          type="button"
          onClick={() => setTab("campaigns")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            tab === "campaigns"
              ? "border-emerald-500 text-white"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          Campaigns &amp; Approvals ({campaigns.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("rates")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            tab === "rates"
              ? "border-emerald-500 text-white"
              : "border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          Pricing Rates &amp; Controls
        </button>
      </div>

      {/* TAB 1: CAMPAIGNS */}
      {tab === "campaigns" && (
        <div className="space-y-6">
          {/* Create Direct / External Brand Ad */}
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">
                Launch Direct / External Brand Ad Campaign
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Headline / Ad Title"
                value={newAd.title}
                onChange={(e) => setNewAd({ ...newAd, title: e.target.value })}
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="text"
                placeholder="Short Subtitle / Offer"
                value={newAd.subtitle}
                onChange={(e) => setNewAd({ ...newAd, subtitle: e.target.value })}
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="text"
                placeholder="Target URL (e.g. /shop or https://...)"
                value={newAd.targetUrl}
                onChange={(e) => setNewAd({ ...newAd, targetUrl: e.target.value })}
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="text"
                placeholder="Image URL (optional)"
                value={newAd.imageUrl}
                onChange={(e) => setNewAd({ ...newAd, imageUrl: e.target.value })}
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <select
                value={newAd.placement}
                onChange={(e) =>
                  setNewAd({ ...newAd, placement: e.target.value as AdPlacement })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                <option value="BANNER_HERO">Banner Slot (/shop)</option>
                <option value="SPONSORED_PRODUCT">Sponsored Product</option>
                <option value="FEATURED_STORE">Featured Store Spotlight</option>
              </select>
              <select
                value={newAd.pricingModel}
                onChange={(e) =>
                  setNewAd({
                    ...newAd,
                    pricingModel: e.target.value as AdPricingModel,
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                <option value="FLAT_RATE">Flat-Rate (Fixed Duration)</option>
                <option value="CPC">CPC (Cost Per Click)</option>
                <option value="CPM">CPM (Per 1,000 Views)</option>
              </select>
              {newAd.pricingModel === "FLAT_RATE" ? (
                <input
                  type="number"
                  min="1"
                  max="365"
                  placeholder="Duration (Days)"
                  value={newAd.durationDays}
                  onChange={(e) =>
                    setNewAd({ ...newAd, durationDays: Number(e.target.value) })
                  }
                  className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
                />
              ) : (
                <input
                  type="number"
                  min={rates.minCampaignBudget}
                  placeholder="Total Budget (₦)"
                  value={newAd.budget}
                  onChange={(e) =>
                    setNewAd({ ...newAd, budget: Number(e.target.value) })
                  }
                  className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
                />
              )}
              <Button
                disabled={saving}
                onClick={async () => {
                  const ok = await callAdminAds(
                    { action: "create_campaign", campaign: newAd },
                    "Ad campaign published and active."
                  );
                  if (ok) {
                    setNewAd({
                      ...newAd,
                      title: "",
                      subtitle: "",
                      imageUrl: "",
                    });
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                Publish Ad Campaign
              </Button>
            </div>
          </div>

          {/* Campaigns List */}
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
            {campaigns.length === 0 ? (
              <p className="p-8 text-center text-xs text-neutral-400">
                No ad campaigns yet. Vendors can submit campaigns from /dashboard/ads or you can create one above.
              </p>
            ) : (
              <div className="divide-y divide-neutral-800">
                {campaigns.map((ad) => {
                  const ctr =
                    ad.impressions > 0
                      ? ((ad.clicks / ad.impressions) * 100).toFixed(2)
                      : "0.00";
                  return (
                    <div
                      key={ad.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white text-sm">
                            {ad.title}
                          </span>
                          <Badge
                            variant={
                              ad.status === "ACTIVE"
                                ? "default"
                                : ad.status === "PENDING_APPROVAL"
                                ? "warning"
                                : "destructive"
                            }
                            className="text-[10px]"
                          >
                            {ad.status}
                          </Badge>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-800 text-neutral-300">
                            {ad.pricingModel}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-neutral-950 border border-neutral-800 text-neutral-400">
                            {PLACEMENT_LABELS[ad.placement]}
                          </span>
                        </div>
                        <p className="text-neutral-400 tabular-nums">
                          {ad.vendorName || "External Brand"} &middot; Campus:{" "}
                          {ad.campusSlug} &middot; Spent{" "}
                          <strong className="text-emerald-400">
                            {formatNGN(ad.spent)}
                          </strong>{" "}
                          / {formatNGN(ad.budget)} &middot;{" "}
                          {ad.impressions.toLocaleString()} views &middot;{" "}
                          {ad.clicks.toLocaleString()} clicks ({ctr}% CTR)
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ad.status === "PENDING_APPROVAL" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() =>
                                callAdminAds(
                                  { action: "update_status", id: ad.id, status: "ACTIVE" },
                                  `Approved "${ad.title}".`
                                )
                              }
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                callAdminAds(
                                  { action: "update_status", id: ad.id, status: "REJECTED" },
                                  `Rejected "${ad.title}".`
                                )
                              }
                              className="border-rose-900/60 text-rose-400 text-xs gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </Button>
                          </>
                        )}
                        {ad.status === "ACTIVE" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              callAdminAds(
                                { action: "update_status", id: ad.id, status: "PAUSED" },
                                `Paused "${ad.title}".`
                              )
                            }
                            className="border-neutral-800 text-xs gap-1"
                          >
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </Button>
                        )}
                        {ad.status === "PAUSED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              callAdminAds(
                                { action: "update_status", id: ad.id, status: "ACTIVE" },
                                `Resumed "${ad.title}".`
                              )
                            }
                            className="border-emerald-800/60 text-emerald-400 text-xs gap-1"
                          >
                            <Play className="w-3.5 h-3.5" /> Resume
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (confirm(`Delete campaign "${ad.title}"?`)) {
                              callAdminAds(
                                { action: "delete_campaign", id: ad.id },
                                `Deleted "${ad.title}".`
                              );
                            }
                          }}
                          className="border-rose-900/60 text-rose-400 text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRICING RATES */}
      {tab === "rates" && (
        <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                Flat-Rate: Sponsored Product (₦ / day)
              </span>
              <input
                type="number"
                value={rates.flatRateProductPerDay}
                onChange={(e) =>
                  setRates({
                    ...rates,
                    flatRateProductPerDay: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                Flat-Rate: Banner Slot (₦ / day)
              </span>
              <input
                type="number"
                value={rates.flatRateBannerPerDay}
                onChange={(e) =>
                  setRates({
                    ...rates,
                    flatRateBannerPerDay: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                Flat-Rate: Featured Store (₦ / day)
              </span>
              <input
                type="number"
                value={rates.flatRateStorePerDay}
                onChange={(e) =>
                  setRates({
                    ...rates,
                    flatRateStorePerDay: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                CPC Default Rate (₦ / click)
              </span>
              <input
                type="number"
                value={rates.defaultCpcRate}
                onChange={(e) =>
                  setRates({ ...rates, defaultCpcRate: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                CPC Minimum Bid (₦ / click)
              </span>
              <input
                type="number"
                value={rates.minCpcRate}
                onChange={(e) =>
                  setRates({ ...rates, minCpcRate: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                CPM Default Rate (₦ / 1,000 views)
              </span>
              <input
                type="number"
                value={rates.defaultCpmRate}
                onChange={(e) =>
                  setRates({ ...rates, defaultCpmRate: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                CPM Minimum Bid (₦ / 1,000 views)
              </span>
              <input
                type="number"
                value={rates.minCpmRate}
                onChange={(e) =>
                  setRates({ ...rates, minCpmRate: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-300">
                Minimum CPC/CPM Budget (₦)
              </span>
              <input
                type="number"
                value={rates.minCampaignBudget}
                onChange={(e) =>
                  setRates({
                    ...rates,
                    minCampaignBudget: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-white">Enable Marketplace Ads</p>
                <p className="text-xs text-neutral-400">
                  Master switch for serving sponsored ads on /shop and /vendors.
                </p>
              </div>
              <input
                type="checkbox"
                checked={rates.adsEnabled}
                onChange={(e) =>
                  setRates({ ...rates, adsEnabled: e.target.checked })
                }
                className="w-5 h-5 accent-emerald-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-white">Require Admin Approval</p>
                <p className="text-xs text-neutral-400">
                  Review vendor-submitted ads before they go live to buyers.
                </p>
              </div>
              <input
                type="checkbox"
                checked={rates.requireAdminApproval}
                onChange={(e) =>
                  setRates({ ...rates, requireAdminApproval: e.target.checked })
                }
                className="w-5 h-5 accent-emerald-600"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <Button
              disabled={saving}
              onClick={() =>
                callAdminAds(
                  { action: "update_rates", rates },
                  "Ad pricing rates & controls updated."
                )
              }
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-2"
            >
              <Save className="w-3.5 h-3.5" />
              Save Pricing Rates
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
