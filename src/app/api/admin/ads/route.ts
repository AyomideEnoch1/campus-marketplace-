export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  computeAdsOverview,
  createAdCampaign,
  deleteAdCampaign,
  getAdPricingRates,
  listAdCampaigns,
  saveAdPricingRates,
  updateAdCampaignStatus,
} from "@/lib/ads-db";
import type {
  AdCampaignStatus,
  AdPlacement,
  AdPricingModel,
} from "@/lib/ads-types";

export async function GET() {
  try {
    await requireAdmin();
    const [campaigns, rates] = await Promise.all([
      listAdCampaigns(),
      getAdPricingRates(),
    ]);
    const overview = computeAdsOverview(campaigns);
    return NextResponse.json(
      { campaigns, rates, overview },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to load ads data" },
      { status: err.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const action = String(body?.action || "");

    if (action === "update_rates") {
      const rates = await saveAdPricingRates(body.rates || {});
      return NextResponse.json({ success: true, rates });
    }

    if (action === "create_campaign") {
      const c = body.campaign || {};
      if (!c.title || !c.targetUrl) {
        return NextResponse.json(
          { error: "Campaign title and target URL are required." },
          { status: 400 }
        );
      }

      const placement: AdPlacement =
        c.placement === "BANNER_HERO" || c.placement === "FEATURED_STORE"
          ? c.placement
          : "SPONSORED_PRODUCT";
      const pricingModel: AdPricingModel =
        c.pricingModel === "CPC" || c.pricingModel === "CPM"
          ? c.pricingModel
          : "FLAT_RATE";
      const rates = await getAdPricingRates();

      const durationDays = Math.max(1, Math.min(365, Number(c.durationDays) || 7));
      let unitRate = Number(c.unitRate) || 0;
      let budget = Number(c.budget) || 0;

      if (pricingModel === "FLAT_RATE") {
        if (unitRate <= 0) {
          unitRate =
            placement === "BANNER_HERO"
              ? rates.flatRateBannerPerDay
              : placement === "FEATURED_STORE"
              ? rates.flatRateStorePerDay
              : rates.flatRateProductPerDay;
        }
        budget = unitRate * durationDays;
      } else if (pricingModel === "CPC") {
        unitRate = Math.max(rates.minCpcRate, unitRate || rates.defaultCpcRate);
        budget = Math.max(rates.minCampaignBudget, budget || rates.minCampaignBudget);
      } else {
        unitRate = Math.max(rates.minCpmRate, unitRate || rates.defaultCpmRate);
        budget = Math.max(rates.minCampaignBudget, budget || rates.minCampaignBudget);
      }

      const created = await createAdCampaign({
        title: c.title,
        subtitle: c.subtitle || null,
        imageUrl: c.imageUrl || null,
        targetUrl: c.targetUrl,
        placement,
        pricingModel,
        status: "ACTIVE",
        advertiserType: "ADMIN_EXTERNAL",
        vendorName: c.vendorName || "Sponsored Brand",
        campusSlug: c.campusSlug || "all",
        budget,
        unitRate,
        durationDays,
        createdByEmail: admin.email,
      });

      return NextResponse.json({ success: true, campaign: created });
    }

    if (action === "update_status") {
      const id = String(body.id || "");
      const status = String(body.status || "") as AdCampaignStatus;
      const allowed: AdCampaignStatus[] = [
        "ACTIVE",
        "PAUSED",
        "REJECTED",
        "EXPIRED",
        "PENDING_APPROVAL",
      ];
      if (!id || !allowed.includes(status)) {
        return NextResponse.json({ error: "Invalid campaign status" }, { status: 400 });
      }
      const updated = await updateAdCampaignStatus(id, status);
      if (!updated) {
        return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, campaign: updated });
    }

    if (action === "delete_campaign") {
      const id = String(body.id || "");
      await deleteAdCampaign(id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to update ads" },
      { status: err.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
