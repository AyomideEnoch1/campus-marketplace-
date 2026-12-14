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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatNGN } from "@/lib/utils";
import type {
  AdCampaignRecord,
  AdPlacement,
  AdPricingModel,
  AdPricingRates,
} from "@/lib/ads-types";

interface VendorAdsData {
  vendor: {
    id: string;
    storeName: string;
    slug: string;
    logoUrl: string | null;
    campusSlug: string;
    status: string;
  };
  products: Array<{
    id: string;
    title: string;
    slug: string;
    price: number;
    images: Array<{ url: string }>;
  }>;
  campuses: Array<{ slug: string; name: string }>;
  campaigns: AdCampaignRecord[];
  rates: AdPricingRates;
}

export function VendorAdsClient() {
  const [data, setData] = React.useState<VendorAdsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [pricingModel, setPricingModel] =
    React.useState<AdPricingModel>("FLAT_RATE");
  const [placement, setPlacement] =
    React.useState<AdPlacement>("SPONSORED_PRODUCT");
  const [productId, setProductId] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [subtitle, setSubtitle] = React.useState("");
  const [campusSlug, setCampusSlug] = React.useState("all");
  const [durationDays, setDurationDays] = React.useState(7);
  const [budget, setBudget] = React.useState(5000);
  const [unitRate, setUnitRate] = React.useState(50);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/vendor/ads", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load vendor ads");
      setData(json);
      if (json.products?.[0]?.id && !productId) {
        setProductId(json.products[0].id);
      }
      if (json.vendor?.campusSlug && campusSlug === "all") {
        setCampusSlug(json.vendor.campusSlug);
      }
      if (json.rates) {
        setBudget(Math.max(5000, json.rates.minCampaignBudget));
      }
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [productId, campusSlug]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!data?.rates) return;
    if (pricingModel === "CPC") setUnitRate(data.rates.defaultCpcRate);
    if (pricingModel === "CPM") setUnitRate(data.rates.defaultCpmRate);
  }, [pricingModel, data?.rates]);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-20 rounded-2xl bg-neutral-100 animate-pulse" />
        <div className="h-96 rounded-2xl bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  const { rates, campaigns, products, campuses } = data;

  const flatDailyRate =
    placement === "BANNER_HERO"
      ? rates.flatRateBannerPerDay
      : placement === "FEATURED_STORE"
      ? rates.flatRateStorePerDay
      : rates.flatRateProductPerDay;

  const estimatedTotalCost =
    pricingModel === "FLAT_RATE" ? flatDailyRate * durationDays : budget;

  const estimatedOutcome =
    pricingModel === "FLAT_RATE"
      ? `Guaranteed placement for ${durationDays} day${durationDays === 1 ? "" : "s"}`
      : pricingModel === "CPC"
      ? `~${Math.floor(budget / Math.max(1, unitRate)).toLocaleString()} verified buyer clicks`
      : `~${Math.floor((budget / Math.max(1, unitRate)) * 1000).toLocaleString()} verified impressions`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/vendor/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pricingModel,
          placement,
          productId,
          title,
          subtitle,
          campusSlug,
          durationDays,
          budget,
          unitRate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to launch campaign");
      setFeedback({
        type: "success",
        text: rates.requireAdminApproval
          ? "Campaign submitted for admin approval! It will go live automatically once approved."
          : "Campaign launched and active on the marketplace!",
      });
      setTitle("");
      setSubtitle("");
      await loadData();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (ad: AdCampaignRecord) => {
    const nextStatus = ad.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    try {
      const res = await fetch("/api/vendor/ads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ad.id, status: nextStatus }),
      });
      if (res.ok) await loadData();
    } catch {}
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight">
            Sponsored Ads &amp; Store Boosts
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 mt-1">
            Promote your products or storefront using Flat-Rate Duration, CPC (Pay-Per-Click), or CPM (Per 1,000 Views).
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={loadData}
          className="text-xs gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Campaign Builder */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-6"
      >
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-700" />
          <h2 className="text-base font-bold text-neutral-950">
            Create New Ad Campaign
          </h2>
        </div>

        {/* Step 1: Choose Pricing Model */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            1. Choose Pricing Model
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(
              [
                {
                  id: "FLAT_RATE" as AdPricingModel,
                  title: "Flat-Rate (Fixed Duration)",
                  desc: `Predictable daily rate from ${formatNGN(rates.flatRateProductPerDay)}/day with guaranteed slot placement.`,
                },
                {
                  id: "CPC" as AdPricingModel,
                  title: "CPC (Cost Per Click)",
                  desc: `Pay only when verified buyers click your ad (from ${formatNGN(rates.minCpcRate)}/click).`,
                },
                {
                  id: "CPM" as AdPricingModel,
                  title: "CPM (Per 1,000 Views)",
                  desc: `Maximize campus awareness at ${formatNGN(rates.defaultCpmRate)} per 1,000 verified impressions.`,
                },
              ] as const
            ).map((opt) => {
              const active = pricingModel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPricingModel(opt.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                      : "border-neutral-200 bg-white hover:border-neutral-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-neutral-950">
                      {opt.title}
                    </span>
                    {active && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Placement, Target & Budget */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="font-semibold text-neutral-700">Ad Placement</span>
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value as AdPlacement)}
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm"
            >
              <option value="SPONSORED_PRODUCT">
                Sponsored Product Card ({formatNGN(rates.flatRateProductPerDay)}/day flat)
              </option>
              <option value="FEATURED_STORE">
                Featured Store Spotlight ({formatNGN(rates.flatRateStorePerDay)}/day flat)
              </option>
              <option value="BANNER_HERO">
                Shop Banner Ad ({formatNGN(rates.flatRateBannerPerDay)}/day flat)
              </option>
            </select>
          </label>

          {placement === "SPONSORED_PRODUCT" && (
            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-700">Select Product</span>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm"
              >
                {products.length === 0 ? (
                  <option value="">No published products yet</option>
                ) : (
                  products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({formatNGN(p.price)})
                    </option>
                  ))
                )}
              </select>
            </label>
          )}

          <label className="space-y-1.5">
            <span className="font-semibold text-neutral-700">Target Campus</span>
            <select
              value={campusSlug}
              onChange={(e) => setCampusSlug(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm"
            >
              <option value="all">All Campuses (Nationwide)</option>
              {campuses.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          {placement === "BANNER_HERO" && (
            <>
              <label className="space-y-1.5">
                <span className="font-semibold text-neutral-700">Banner Headline</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Back-to-School Laptop Deals — 20% Off"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-neutral-700">Short Subtitle</span>
                <input
                  type="text"
                  placeholder="Optional promo copy"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm"
                />
              </label>
            </>
          )}

          {pricingModel === "FLAT_RATE" ? (
            <label className="space-y-1.5">
              <span className="font-semibold text-neutral-700">Duration (Days)</span>
              <input
                type="number"
                min={1}
                max={90}
                value={durationDays}
                onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm tabular-nums"
              />
            </label>
          ) : (
            <>
              <label className="space-y-1.5">
                <span className="font-semibold text-neutral-700">
                  Total Budget (Min {formatNGN(rates.minCampaignBudget)})
                </span>
                <input
                  type="number"
                  min={rates.minCampaignBudget}
                  step={500}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-neutral-700">
                  {pricingModel === "CPC"
                    ? `Bid Per Click (Min ${formatNGN(rates.minCpcRate)})`
                    : `Bid Per 1,000 Views (Min ${formatNGN(rates.minCpmRate)})`}
                </span>
                <input
                  type="number"
                  min={pricingModel === "CPC" ? rates.minCpcRate : rates.minCpmRate}
                  value={unitRate}
                  onChange={(e) => setUnitRate(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm tabular-nums"
                />
              </label>
            </>
          )}
        </div>

        {/* Live Cost Summary Bar */}
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Campaign Estimate ({pricingModel})
            </p>
            <p className="text-lg font-extrabold text-neutral-950 tabular-nums">
              {formatNGN(estimatedTotalCost)}{" "}
              <span className="text-xs font-medium text-neutral-600">
                &mdash; {estimatedOutcome}
              </span>
            </p>
          </div>
          <Button
            type="submit"
            disabled={submitting || (placement === "SPONSORED_PRODUCT" && products.length === 0)}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs gap-2"
          >
            <Megaphone className="w-4 h-4" />
            {submitting
              ? "Submitting..."
              : rates.requireAdminApproval
              ? "Submit Campaign for Approval"
              : "Launch Ad Campaign"}
          </Button>
        </div>
      </form>

      {/* Active & Past Campaigns */}
      <div className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200">
          <h3 className="text-sm font-bold text-neutral-950">
            Your Ad Campaigns ({campaigns.length})
          </h3>
        </div>

        {campaigns.length === 0 ? (
          <p className="p-8 text-center text-xs text-neutral-500">
            You haven&rsquo;t created any sponsored campaigns yet. Launch your first Flat-Rate, CPC, or CPM ad above.
          </p>
        ) : (
          <div className="divide-y divide-neutral-200">
            {campaigns.map((ad) => {
              const ctr =
                ad.impressions > 0
                  ? ((ad.clicks / ad.impressions) * 100).toFixed(2)
                  : "0.00";
              const pctUsed =
                ad.budget > 0 ? Math.min(100, (ad.spent / ad.budget) * 100) : 0;

              return (
                <div
                  key={ad.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-neutral-950 text-sm">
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
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-100 text-neutral-700">
                        {ad.pricingModel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-neutral-600 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-neutral-400" />
                        {ad.impressions.toLocaleString()} views
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MousePointerClick className="w-3.5 h-3.5 text-neutral-400" />
                        {ad.clicks.toLocaleString()} clicks ({ctr}% CTR)
                      </span>
                      <span>
                        Spent <strong className="text-neutral-950">{formatNGN(ad.spent)}</strong> /{" "}
                        {formatNGN(ad.budget)}
                      </span>
                    </div>

                    {ad.pricingModel !== "FLAT_RATE" && (
                      <div className="h-1.5 max-w-xs rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600"
                          style={{ width: `${pctUsed}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {(ad.status === "ACTIVE" || ad.status === "PAUSED") && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleStatus(ad)}
                      className="text-xs gap-1.5 self-start lg:self-center"
                    >
                      {ad.status === "ACTIVE" ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Resume
                        </>
                      )}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
