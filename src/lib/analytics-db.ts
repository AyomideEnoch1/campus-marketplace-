import { prisma } from "@/lib/prisma";
import type {
  AdminAnalyticsData,
  DailyMetricPoint,
  OrderStatusSummary,
  CampusPerformanceItem,
} from "@/components/admin/AdminOverviewCharts";

export interface PageTrafficItem {
  path: string;
  views: number;
  uniqueVisitors: number;
}

export interface TrafficWindowData {
  windowLabel: string;
  totalViews: number;
  uniqueVisitors: number;
  topPages: PageTrafficItem[];
}

export interface AdminTrafficSummary {
  "24h": TrafficWindowData;
  "7d": TrafficWindowData;
  "30d": TrafficWindowData;
}

export interface RecentVendorItem {
  id: string;
  storeName: string;
  status: string;
  createdAt: string;
  userFullName: string;
  campusName: string;
  productCount: number;
}

export interface RecentProductItem {
  id: string;
  title: string;
  price: number;
  status: string;
  vendorStoreName: string;
  categoryName: string;
}

export interface AdminOverviewPayload {
  generatedAt: string;
  kpis: {
    totalRevenue: number;
    pendingVolume: number;
    paidOrderCount: number;
    avgOrderValue: number;
    totalVendors: number;
    pendingVendors: number;
    publishedProducts: number;
    totalProducts: number;
    totalOrders: number;
    totalCampuses: number;
  };
  analytics: AdminAnalyticsData;
  traffic: AdminTrafficSummary;
  recentVendors: RecentVendorItem[];
  recentProducts: RecentProductItem[];
}

let pageViewTableReady = false;
let ensureTablePromise: Promise<void> | null = null;

/**
 * Ensures the PageView table and its indexes exist in PostgreSQL.
 * Runs at most once per serverless instance so production tracking works
 * immediately even if `prisma db push` has not been run manually.
 */
export async function ensurePageViewTable(): Promise<void> {
  if (process.env.CLOUDFLARE_WORKERS === "true") {
    pageViewTableReady = true;
    return;
  }
  if (pageViewTableReady) return;
  if (ensureTablePromise) return ensureTablePromise;

  ensureTablePromise = (async () => {
    try {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "PageView" (
          "id" TEXT NOT NULL,
          "path" TEXT NOT NULL,
          "visitorId" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "PageView_pkey" PRIMARY KEY ("id")
        );
      `);
      await prisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "PageView_createdAt_idx" ON "PageView"("createdAt");`
      );
      await prisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "PageView_path_idx" ON "PageView"("path");`
      );
      await prisma.$executeRawUnsafe(
        `CREATE INDEX IF NOT EXISTS "PageView_visitorId_idx" ON "PageView"("visitorId");`
      );
      pageViewTableReady = true;
    } catch {
      // Allow retry on next invocation if DB was momentarily unreachable
      pageViewTableReady = false;
    } finally {
      ensureTablePromise = null;
    }
  })();

  return ensureTablePromise;
}

function toDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toShortDateLabel(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

async function queryTrafficWindow(
  since: Date,
  windowLabel: string
): Promise<TrafficWindowData> {
  const rows = await prisma.pageView.findMany({
    where: { createdAt: { gte: since } },
    select: { path: true, visitorId: true },
  });

  const uniqueAll = new Set<string>();
  const byPath = new Map<string, { views: number; visitors: Set<string> }>();

  for (const row of rows) {
    uniqueAll.add(row.visitorId);
    let entry = byPath.get(row.path);
    if (!entry) {
      entry = { views: 0, visitors: new Set<string>() };
      byPath.set(row.path, entry);
    }
    entry.views += 1;
    entry.visitors.add(row.visitorId);
  }

  const topPages: PageTrafficItem[] = Array.from(byPath.entries())
    .map(([path, stats]) => ({
      path,
      views: stats.views,
      uniqueVisitors: stats.visitors.size,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);

  return {
    windowLabel,
    totalViews: rows.length,
    uniqueVisitors: uniqueAll.size,
    topPages,
  };
}

export async function getAdminOverviewData(): Promise<AdminOverviewPayload> {
  await ensurePageViewTable();

  const now = new Date();
  const startDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29)
  );
  const since24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const since7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const since30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalVendors,
    pendingVendors,
    totalProducts,
    totalCampuses,
    totalOrders,
    recentVendorsRaw,
    recentProductsRaw,
    ordersLast30Days,
    allOrdersForGmv,
    usersLast30Days,
    orderStatusGroups,
    campusStats,
    vendorStatusGroups,
    productStatusGroups,
    userRoleGroups,
  ] = await Promise.all([
    prisma.vendorProfile.count(),
    prisma.vendorProfile.count({ where: { status: "PENDING" } }),
    prisma.product.count(),
    prisma.campus.count({ where: { isActive: true } }),
    prisma.order.count(),
    prisma.vendorProfile.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { fullName: true } },
        campus: { select: { name: true } },
        _count: { select: { products: true } },
      },
    }),
    prisma.product.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        vendor: { select: { storeName: true } },
        category: { select: { name: true } },
      },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: startDay } },
      select: {
        totalAmount: true,
        status: true,
        escrow_status: true,
        paid_at: true,
        createdAt: true,
      },
    }),
    prisma.order.findMany({
      select: {
        totalAmount: true,
        status: true,
        escrow_status: true,
        paid_at: true,
      },
    }),
    prisma.user.findMany({
      where: { createdAt: { gte: startDay } },
      select: { createdAt: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { id: true },
      _sum: { totalAmount: true },
    }),
    prisma.campus.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        vendors: {
          where: { status: "APPROVED" },
          select: {
            id: true,
            _count: {
              select: {
                products: { where: { status: "PUBLISHED" } },
              },
            },
          },
        },
      },
    }),
    prisma.vendorProfile.groupBy({
      by: ["status", "sellerType"],
      _count: { id: true },
    }),
    prisma.product.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.user.groupBy({
      by: ["role"],
      _count: { id: true },
    }),
  ]);

  // 30-day chronological series
  const seriesMap = new Map<string, DailyMetricPoint>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(
      Date.UTC(
        startDay.getUTCFullYear(),
        startDay.getUTCMonth(),
        startDay.getUTCDate() + i
      )
    );
    const key = toDateKey(d);
    seriesMap.set(key, {
      date: key,
      label: toShortDateLabel(d),
      orders: 0,
      revenue: 0,
      signups: 0,
    });
  }

  const isSettledOrPaidOrder = (order: {
    status: string;
    escrow_status: string | null;
    paid_at: Date | null;
  }) => {
    if (order.status === "CANCELLED") return false;
    const escrow = (order.escrow_status || "").toLowerCase();
    if (escrow === "refunded") return false;
    return (
      Boolean(order.paid_at) ||
      escrow === "paid" ||
      escrow === "held" ||
      escrow === "released" ||
      order.status === "CONFIRMED" ||
      order.status === "DELIVERED"
    );
  };

  for (const order of ordersLast30Days) {
    const bucket = seriesMap.get(toDateKey(order.createdAt));
    if (bucket) {
      bucket.orders += 1;
      if (isSettledOrPaidOrder(order)) {
        bucket.revenue += order.totalAmount || 0;
      }
    }
  }

  for (const u of usersLast30Days) {
    const bucket = seriesMap.get(toDateKey(u.createdAt));
    if (bucket) {
      bucket.signups += 1;
    }
  }

  const dailySeries = Array.from(seriesMap.values());

  // Order statuses
  const statusMap = new Map<string, { count: number; revenue: number }>();
  for (const g of orderStatusGroups) {
    statusMap.set(g.status, {
      count: g._count.id,
      revenue: g._sum.totalAmount || 0,
    });
  }

  const orderedStatusKeys = ["DELIVERED", "CONFIRMED", "PENDING", "CANCELLED"];
  const orderStatuses: OrderStatusSummary[] = orderedStatusKeys.map((status) => ({
    status,
    count: statusMap.get(status)?.count ?? 0,
    revenue: statusMap.get(status)?.revenue ?? 0,
  }));

  let totalRevenue = 0;
  let pendingVolume = 0;
  let paidOrderCount = 0;
  for (const o of allOrdersForGmv) {
    if (isSettledOrPaidOrder(o)) {
      totalRevenue += o.totalAmount || 0;
      paidOrderCount += 1;
    } else if (o.status === "PENDING") {
      pendingVolume += o.totalAmount || 0;
    }
  }
  const avgOrderValue =
    paidOrderCount > 0 ? Math.round(totalRevenue / paidOrderCount) : 0;

  // Campuses
  const campuses: CampusPerformanceItem[] = campusStats
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      vendors: c.vendors.length,
      products: c.vendors.reduce(
        (sum, v) => sum + (v._count.products || 0),
        0
      ),
    }))
    .sort((a, b) => b.products - a.products || b.vendors - a.vendors);

  // Vendors
  let approvedVendors = 0;
  let pendingVendorCount = 0;
  let otherVendors = 0;
  let studentVendors = 0;
  let nonStudentVendors = 0;

  for (const g of vendorStatusGroups) {
    const count = g._count.id;
    if (g.status === "APPROVED") approvedVendors += count;
    else if (g.status === "PENDING") pendingVendorCount += count;
    else otherVendors += count;

    if (g.sellerType === "guest") nonStudentVendors += count;
    else studentVendors += count;
  }

  // Products
  let publishedProducts = 0;
  let draftProducts = 0;
  let flaggedOrHiddenProducts = 0;

  for (const g of productStatusGroups) {
    const count = g._count.id;
    if (g.status === "PUBLISHED") publishedProducts += count;
    else if (g.status === "DRAFT") draftProducts += count;
    else flaggedOrHiddenProducts += count;
  }

  // Users
  let totalUsers = 0;
  let buyers = 0;
  let vendorUsers = 0;
  let ambassadors = 0;

  for (const g of userRoleGroups) {
    const count = g._count.id;
    totalUsers += count;
    if (g.role === "BUYER") buyers += count;
    else if (g.role === "VENDOR") vendorUsers += count;
    else if (g.role === "AMBASSADOR") ambassadors += count;
  }

  // Site Traffic across 24H, 7D, 30D
  let traffic: AdminTrafficSummary = {
    "24h": { windowLabel: "Last 24 hours", totalViews: 0, uniqueVisitors: 0, topPages: [] },
    "7d": { windowLabel: "Last 7 days", totalViews: 0, uniqueVisitors: 0, topPages: [] },
    "30d": { windowLabel: "Last 30 days", totalViews: 0, uniqueVisitors: 0, topPages: [] },
  };

  try {
    const [t24h, t7d, t30d] = await Promise.all([
      queryTrafficWindow(since24h, "Last 24 hours"),
      queryTrafficWindow(since7d, "Last 7 days"),
      queryTrafficWindow(since30d, "Last 30 days"),
    ]);
    traffic = { "24h": t24h, "7d": t7d, "30d": t30d };
  } catch {
    // Fallback to zeros only if DB fails
  }

  return {
    generatedAt: now.toISOString(),
    kpis: {
      totalRevenue,
      pendingVolume,
      paidOrderCount,
      avgOrderValue,
      totalVendors,
      pendingVendors,
      publishedProducts,
      totalProducts,
      totalOrders,
      totalCampuses,
    },
    analytics: {
      dailySeries,
      orderStatuses,
      totalRevenue,
      avgOrderValue,
      campuses,
      vendorBreakdown: {
        approved: approvedVendors,
        pending: pendingVendorCount,
        other: otherVendors,
        student: studentVendors,
        nonStudent: nonStudentVendors,
      },
      productBreakdown: {
        published: publishedProducts,
        draft: draftProducts,
        flaggedOrHidden: flaggedOrHiddenProducts,
      },
      userBreakdown: {
        total: totalUsers,
        buyers,
        vendors: vendorUsers,
        ambassadors,
        last30Days: usersLast30Days.length,
      },
    },
    traffic,
    recentVendors: recentVendorsRaw.map((v) => ({
      id: v.id,
      storeName: v.storeName,
      status: v.status,
      createdAt: v.createdAt.toISOString(),
      userFullName: v.user.fullName,
      campusName: v.campus.name,
      productCount: v._count.products,
    })),
    recentProducts: recentProductsRaw.map((p) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      status: p.status,
      vendorStoreName: p.vendor.storeName,
      categoryName: p.category.name,
    })),
  };
}
