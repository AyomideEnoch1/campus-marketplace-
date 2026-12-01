export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { notificationService } from "@/lib/email/notification-service";
import { processEmailQueueBatch } from "@/lib/email/queue-processor";
import { APP_BASE_URL } from "@/lib/email/templates/base";

async function isAuthorizedCaller(req: NextRequest): Promise<{ ok: boolean; isManualAdmin: boolean }> {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret) {
    if (
      authHeader === `Bearer ${cronSecret}` ||
      req.nextUrl.searchParams.get("secret") === cronSecret
    ) {
      return { ok: true, isManualAdmin: false };
    }
  } else if (process.env.NODE_ENV !== "production") {
    return { ok: true, isManualAdmin: false };
  }

  // Fallback: allow authenticated ADMIN / SUPERADMIN manual trigger from dashboard
  const session = await getSession();
  if (session && (session.role === "ADMIN" || session.role === "SUPERADMIN")) {
    return { ok: true, isManualAdmin: true };
  }

  return { ok: false, isManualAdmin: false };
}

export async function GET(req: NextRequest) {
  return handleNewArrivalsDigest(req);
}

export async function POST(req: NextRequest) {
  return handleNewArrivalsDigest(req);
}

async function handleNewArrivalsDigest(req: NextRequest) {
  try {
    const auth = await isAuthorizedCaller(req);
    if (!auth.ok) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const lookbackDays = Number(req.nextUrl.searchParams.get("days") || body?.days || 7);
    const cooldownHours = Number(req.nextUrl.searchParams.get("cooldownHours") || body?.cooldownHours || 72);
    const batchSize = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("batchSize") || body?.batchSize || 35)));
    const force = req.nextUrl.searchParams.get("force") === "true" || body?.force === true;

    const sinceDate = new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000);

    // 1. Fetch newly uploaded published products from approved, active vendors
    let newProducts = await prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        stock: { gt: 0 },
        createdAt: { gte: sinceDate },
        vendor: {
          status: "APPROVED",
          accessState: { in: ["ACTIVE_PAID", "ACTIVE_COUPON"] },
        },
      },
      include: {
        vendor: {
          select: {
            storeName: true,
            campus: { select: { id: true, name: true } },
          },
        },
        images: { take: 1, orderBy: { position: "asc" }, select: { url: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 24,
    });

    // If manually forced by admin and no products uploaded in the last N days, fall back to latest published products
    if (newProducts.length === 0 && (force || auth.isManualAdmin)) {
      newProducts = await prisma.product.findMany({
        where: {
          status: "PUBLISHED",
          stock: { gt: 0 },
          vendor: { status: "APPROVED" },
        },
        include: {
          vendor: {
            select: {
              storeName: true,
              campus: { select: { id: true, name: true } },
            },
          },
          images: { take: 1, orderBy: { position: "asc" }, select: { url: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      });
    }

    if (newProducts.length === 0) {
      const queueSummary = await processEmailQueueBatch(25).catch(() => null);
      return NextResponse.json({
        success: true,
        message: "No newly uploaded products found for this period. Digest skipped.",
        sentCount: 0,
        queueSummary,
      });
    }

    // 2. Find verified users eligible for new arrivals emails (respecting marketingEmails preference)
    const cooldownSince = new Date(Date.now() - cooldownHours * 60 * 60 * 1000);

    const [suppressedRows, recentlySentLogs, users] = await Promise.all([
      prisma.emailSuppression.findMany({ select: { email: true } }),
      prisma.emailLog.findMany({
        where: {
          templateId: "buyer_new_arrivals",
          status: { in: ["SENT", "SIMULATED"] },
          createdAt: { gte: cooldownSince },
        },
        select: { recipient: true },
      }),
      prisma.user.findMany({
        where: {
          role: { in: ["BUYER", "VENDOR"] },
          emailVerified: { not: null },
          NOT: { email: { endsWith: "@guest.campustrade.ng" } },
          OR: [
            { emailPreference: { is: null } },
            { emailPreference: { marketingEmails: true } },
          ],
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          emailPreference: { select: { unsubscribeToken: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    ]);

    const suppressedSet = new Set(suppressedRows.map((s) => s.email.toLowerCase()));
    const recentRecipients = new Set(recentlySentLogs.map((l) => l.recipient.toLowerCase()));
    const seenEmails = new Set<string>();

    const eligibleUsers: typeof users = [];
    for (const u of users) {
      const email = u.email?.trim().toLowerCase();
      if (!email || !email.includes("@")) continue;
      if (suppressedSet.has(email)) continue;
      if (!force && recentRecipients.has(email)) continue;
      if (seenEmails.has(email)) continue; // Avoid emailing same person twice if dual BUYER/VENDOR
      seenEmails.add(email);
      eligibleUsers.push(u);
      if (eligibleUsers.length >= batchSize) break;
    }

    if (eligibleUsers.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No eligible recipients outside cooldown window.",
        sentCount: 0,
        newProductsCount: newProducts.length,
      });
    }

    // Load user campus preferences in a single batch
    const campusKeys = eligibleUsers.map((u) => `user_campus:${u.id}`);
    const campusSettings = await prisma.siteSetting.findMany({
      where: { key: { in: campusKeys } },
    });
    const userCampusMap = new Map<string, string>();
    campusSettings.forEach((s) => {
      userCampusMap.set(s.key.replace("user_campus:", ""), s.value);
    });

    const formatProduct = (p: (typeof newProducts)[number]) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      storeName: p.vendor.storeName,
      campusName: p.vendor.campus?.name,
      imageUrl: p.images[0]?.url,
    });

    let sentCount = 0;
    let failedCount = 0;

    for (let i = 0; i < eligibleUsers.length; i++) {
      const u = eligibleUsers[i];

      // Space out Resend requests gently to stay below 2 req/sec limit
      if (i > 0) {
        await new Promise((r) => setTimeout(r, 550));
      }

      // Ensure user has an unsubscribe token
      let unsubToken = u.emailPreference?.unsubscribeToken;
      if (!unsubToken) {
        const pref = await prisma.emailPreference.upsert({
          where: { userId: u.id },
          create: { userId: u.id },
          update: {},
          select: { unsubscribeToken: true },
        });
        unsubToken = pref.unsubscribeToken;
      }

      const targetCampusId = userCampusMap.get(u.id);
      const campusProducts = targetCampusId
        ? newProducts.filter((p) => p.vendor.campus?.id === targetCampusId)
        : [];
      const selectedProducts = (campusProducts.length >= 2 ? campusProducts : newProducts)
        .slice(0, 6)
        .map(formatProduct);

      const campusName = campusProducts.length >= 2 ? campusProducts[0].vendor.campus?.name : undefined;
      const unsubscribeUrl = `${APP_BASE_URL}/api/email/unsubscribe?token=${encodeURIComponent(unsubToken)}&type=marketing`;

      const res = await notificationService.notifyBuyerNewArrivals({
        email: u.email,
        recipientName: u.fullName || "Campus Member",
        campusName,
        items: selectedProducts,
        unsubscribeUrl,
        awaitDispatch: true,
      });

      if (res.success) {
        sentCount++;
      } else {
        failedCount++;
      }
    }

    // Flush any pending/retryable items in the email outbox
    const queueSummary = await processEmailQueueBatch(25).catch(() => null);

    return NextResponse.json({
      success: true,
      message: `New arrivals digest dispatched to ${sentCount} user(s).`,
      sentCount,
      failedCount,
      newProductsCount: newProducts.length,
      queueSummary,
    });
  } catch (error: any) {
    console.error("[New Arrivals Digest Error]:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send new arrivals digest" },
      { status: 500 }
    );
  }
}
