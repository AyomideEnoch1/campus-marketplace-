export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createAdCampaign,
  getAdPricingRates,
  listAdCampaigns,
  updateAdCampaignStatus,
} from "@/lib/ads-db";
import type { AdPlacement, AdPricingModel } from "@/lib/ads-types";

async function getAuthenticatedVendor() {
  const session = await getSession();
  if (!session?.id) return null;

  const vendor = await prisma.vendorProfile.findUnique({
    where: { userId: session.id },
    include: {
      campus: { select: { slug: true, name: true } },
      products: {
        where: { status: "PUBLISHED" },
        take: 50,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          images: { take: 1, select: { url: true } },
        },
      },
    },
  });

  if (!vendor) return null;
  return { session, vendor };
}

export async function GET() {
  try {
    const ctx = await getAuthenticatedVendor();
    if (!ctx) {
      return NextResponse.json(
        { error: "Vendor account required." },
        { status: 401 }
      );
    }

    const [campaigns, rates, campuses] = await Promise.all([
      listAdCampaigns({ vendorId: ctx.vendor.id }),
      getAdPricingRates(),
      prisma.campus.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { slug: true, name: true },
      }),
    ]);

    return NextResponse.json(
      {
        vendor: {
          id: ctx.vendor.id,
          storeName: ctx.vendor.storeName,
          slug: ctx.vendor.slug,
          logoUrl: ctx.vendor.logo,
          campusSlug: ctx.vendor.campus?.slug || "all",
          status: ctx.vendor.status,
        },
        products: ctx.vendor.products,
        campuses,
        campaigns,
        rates,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to load vendor ads" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await getAuthenticatedVendor();
    if (!ctx) {
      return NextResponse.json(
        { error: "Vendor account required." },
        { status: 401 }
      );
    }

    const rates = await getAdPricingRates();
    if (!rates.adsEnabled) {
      return NextResponse.json(
        { error: "Marketplace advertising is currently paused by administrators." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const placement: AdPlacement =
      body.placement === "BANNER_HERO" || body.placement === "FEATURED_STORE"
        ? body.placement
        : "SPONSORED_PRODUCT";
    const pricingModel: AdPricingModel =
      body.pricingModel === "CPC" || body.pricingModel === "CPM"
        ? body.pricingModel
        : "FLAT_RATE";

    const durationDays = Math.max(1, Math.min(90, Math.round(Number(body.durationDays) || 7)));

    let title = String(body.title || "").trim();
    let subtitle = String(body.subtitle || "").trim() || null;
    let imageUrl = String(body.imageUrl || "").trim() || null;
    let targetUrl = `/store/${ctx.vendor.slug}`;
    let productId: string | null = null;

    if (placement === "SPONSORED_PRODUCT") {
      const selectedProduct = ctx.vendor.products.find(
        (p) => p.id === body.productId
      );
      if (!selectedProduct) {
        return NextResponse.json(
          { error: "Please select one of your published products to promote." },
          { status: 400 }
        );
      }
      productId = selectedProduct.id;
      title = title || selectedProduct.title;
      subtitle = subtitle || `₦${selectedProduct.price.toLocaleString()} · ${ctx.vendor.storeName}`;
      imageUrl = imageUrl || selectedProduct.images?.[0]?.url || null;
      targetUrl = `/product/${selectedProduct.slug}`;
    } else if (placement === "FEATURED_STORE") {
      title = title || ctx.vendor.storeName;
      subtitle = subtitle || `Verified Campus Store · ${ctx.vendor.campus?.name || "Ọjà"}`;
      imageUrl = imageUrl || ctx.vendor.logo || null;
      targetUrl = `/store/${ctx.vendor.slug}`;
    } else {
      if (!title) {
        return NextResponse.json(
          { error: "Banner headline is required." },
          { status: 400 }
        );
      }
      if (typeof body.targetUrl === "string" && body.targetUrl.startsWith("/")) {
        targetUrl = body.targetUrl.trim();
      }
      imageUrl = imageUrl || ctx.vendor.logo || null;
    }

    let unitRate = 0;
    let budget = 0;

    if (pricingModel === "FLAT_RATE") {
      unitRate =
        placement === "BANNER_HERO"
          ? rates.flatRateBannerPerDay
          : placement === "FEATURED_STORE"
          ? rates.flatRateStorePerDay
          : rates.flatRateProductPerDay;
      budget = unitRate * durationDays;
    } else if (pricingModel === "CPC") {
      unitRate = Math.max(rates.minCpcRate, Number(body.unitRate) || rates.defaultCpcRate);
      budget = Number(body.budget) || 0;
      if (budget < rates.minCampaignBudget) {
        return NextResponse.json(
          {
            error: `Minimum campaign budget for CPC is ₦${rates.minCampaignBudget.toLocaleString()}.`,
          },
          { status: 400 }
        );
      }
    } else {
      unitRate = Math.max(rates.minCpmRate, Number(body.unitRate) || rates.defaultCpmRate);
      budget = Number(body.budget) || 0;
      if (budget < rates.minCampaignBudget) {
        return NextResponse.json(
          {
            error: `Minimum campaign budget for CPM is ₦${rates.minCampaignBudget.toLocaleString()}.`,
          },
          { status: 400 }
        );
      }
    }

    const initialStatus = rates.requireAdminApproval
      ? "PENDING_APPROVAL"
      : "ACTIVE";

    const campaign = await createAdCampaign({
      title,
      subtitle,
      imageUrl,
      targetUrl,
      placement,
      pricingModel,
      status: initialStatus,
      advertiserType: "VENDOR",
      vendorId: ctx.vendor.id,
      vendorName: ctx.vendor.storeName,
      productId,
      campusSlug: body.campusSlug || ctx.vendor.campus?.slug || "all",
      budget,
      unitRate,
      durationDays,
      createdByEmail: ctx.session.email,
    });

    return NextResponse.json({ success: true, campaign });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to create ad campaign" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await getAuthenticatedVendor();
    if (!ctx) {
      return NextResponse.json(
        { error: "Vendor account required." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const id = String(body.id || "");
    const status = body.status === "PAUSED" ? "PAUSED" : body.status === "ACTIVE" ? "ACTIVE" : null;

    if (!id || !status) {
      return NextResponse.json({ error: "Invalid status toggle" }, { status: 400 });
    }

    const updated = await updateAdCampaignStatus(id, status, ctx.vendor.id);
    if (!updated) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, campaign: updated });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to update campaign" },
      { status: 500 }
    );
  }
}
