import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Users,
  Package,
  ShoppingBag,
  ArrowUpRight,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatNGN } from "@/lib/utils";
import type { PageTrafficItem } from "@/components/admin/TrafficPieChart";
import type {
  AdminAnalyticsData,
  DailyMetricPoint,
  OrderStatusSummary,
  CampusPerformanceItem,
} from "@/components/admin/AdminOverviewCharts";

const AdminOverviewCharts = dynamic(
  () =>
    import("@/components/admin/AdminOverviewCharts").then(
      (m) => m.AdminOverviewCharts
    ),
  {
    loading: () => (
      <div className="space-y-6">
        <div className="h-[340px] rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="h-72 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
          <div className="h-72 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
        </div>
      </div>
    ),
  }
);

const TrafficPieChart = dynamic(
  () => import("@/components/admin/TrafficPieChart").then((m) => m.TrafficPieChart),
  {
    loading: () => (
      <div className="h-72 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
    ),
  }
);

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

async function getAdminMetrics() {
  const now = new Date();
  const startDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29)
  );

  const [
    totalVendors,
    pendingVendors,
    totalProducts,
    totalCampuses,
    totalOrders,
    recentVendors,
    recentProducts,
    ordersLast30Days,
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
        user: { select: { fullName: true, email: true } },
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
      select: { totalAmount: true, status: true, createdAt: true },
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

  // Build 30-day chronological series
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

  for (const order of ordersLast30Days) {
    const key = toDateKey(order.createdAt);
    const bucket = seriesMap.get(key);
    if (bucket) {
      bucket.orders += 1;
      if (order.status !== "CANCELLED") {
        bucket.revenue += order.totalAmount || 0;
      }
    }
  }

  for (const u of usersLast30Days) {
    const key = toDateKey(u.createdAt);
    const bucket = seriesMap.get(key);
    if (bucket) {
      bucket.signups += 1;
    }
  }

  const dailySeries = Array.from(seriesMap.values());

  // Normalize order statuses in formal executive order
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

  // Non-cancelled GMV and Average Order Value
  let totalRevenue = 0;
  let nonCancelledOrderCount = 0;
  for (const s of orderStatuses) {
    if (s.status !== "CANCELLED") {
      totalRevenue += s.revenue;
      nonCancelledOrderCount += s.count;
    }
  }
  const avgOrderValue =
    nonCancelledOrderCount > 0
      ? Math.round(totalRevenue / nonCancelledOrderCount)
      : 0;

  // Campus activity comparison
  const campuses: CampusPerformanceItem[] = campusStats
    .map((c) => {
      const products = c.vendors.reduce(
        (sum, v) => sum + (v._count.products || 0),
        0
      );
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        vendors: c.vendors.length,
        products,
      };
    })
    .sort((a, b) => b.products - a.products || b.vendors - a.vendors);

  // Vendor composition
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

  // Product catalog health
  let publishedProducts = 0;
  let draftProducts = 0;
  let flaggedOrHiddenProducts = 0;

  for (const g of productStatusGroups) {
    const count = g._count.id;
    if (g.status === "PUBLISHED") publishedProducts += count;
    else if (g.status === "DRAFT") draftProducts += count;
    else flaggedOrHiddenProducts += count;
  }

  // User base breakdown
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

  const analytics: AdminAnalyticsData = {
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
  };

  let totalViews = 0;
  let uniqueVisitors = 0;
  let topPages: PageTrafficItem[] = [];

  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [viewsCount, visitorGroups, pageGroups] = await Promise.all([
      prisma.pageView.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.pageView.groupBy({
        by: ["visitorId"],
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.pageView.groupBy({
        by: ["path"],
        where: { createdAt: { gte: thirtyDaysAgo } },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 8,
      }),
    ]);

    totalViews = viewsCount;
    uniqueVisitors = visitorGroups.length;
    topPages = pageGroups.map((g) => ({
      path: g.path,
      views: g._count.id,
    }));
  } catch {
    // Gracefully fall back if PageView table has not been migrated yet
  }

  return {
    totalVendors,
    pendingVendors,
    totalProducts,
    totalCampuses,
    totalOrders,
    recentVendors,
    recentProducts,
    totalViews,
    uniqueVisitors,
    topPages,
    analytics,
  };
}

export default async function AdminDashboardPage() {
  const {
    totalVendors,
    pendingVendors,
    totalProducts,
    totalCampuses,
    totalOrders,
    recentVendors,
    recentProducts,
    totalViews,
    uniqueVisitors,
    topPages,
    analytics,
  } = await getAdminMetrics();

  const statCards = [
    {
      label: "Gross Volume (GMV)",
      value: formatNGN(analytics.totalRevenue),
      sub: `Avg ${formatNGN(analytics.avgOrderValue)} / order`,
      icon: Wallet,
      color: "text-emerald-400 bg-emerald-950/60 border-emerald-800/60",
    },
    {
      label: "Total Vendors",
      value: totalVendors.toLocaleString(),
      sub: `${pendingVendors} awaiting approval`,
      icon: Users,
      color: "text-blue-400 bg-blue-950/60 border-blue-800/60",
    },
    {
      label: "Active Products",
      value: analytics.productBreakdown.published.toLocaleString(),
      sub: `${totalProducts.toLocaleString()} total listings`,
      icon: Package,
      color: "text-amber-400 bg-amber-950/60 border-amber-800/60",
    },
    {
      label: "Order Requests",
      value: totalOrders.toLocaleString(),
      sub: `Across ${totalCampuses} active campuses`,
      icon: ShoppingBag,
      color: "text-purple-400 bg-purple-950/60 border-purple-800/60",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Platform Overview
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Executive analytics, campus marketplace activity, and vendor moderation control
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/admin/users?action=add">
            <Button size="sm" variant="outline" className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 gap-1.5 font-bold text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              + Add Admin
            </Button>
          </Link>
          <Link href="/admin/vendors">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 font-bold text-xs">
              Manage Vendors ({pendingVendors} Pending)
            </Button>
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="p-3.5 sm:p-5 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs font-semibold text-neutral-400 uppercase tracking-wider truncate">
                  {stat.label}
                </p>
                <h3 className="text-lg sm:text-2xl lg:text-[26px] font-extrabold text-white mt-0.5 sm:mt-1 tabular-nums truncate">
                  {stat.value}
                </h3>
                <p className="text-[10px] sm:text-xs text-neutral-400 mt-0.5 sm:mt-1 truncate">{stat.sub}</p>
              </div>
              <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 ${stat.color}`}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Executive Graphical Analytics Suite */}
      <AdminOverviewCharts data={analytics} />

      {/* Site Traffic & Most Visited Pages Pie Chart */}
      <TrafficPieChart
        totalViews={totalViews}
        uniqueVisitors={uniqueVisitors}
        topPages={topPages}
        windowDays={30}
      />

      {/* Two Column Section: Recent Vendors & Recent Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Vendors */}
        <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              Registered Student Vendors
            </h3>
            <Link
              href="/admin/vendors"
              className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {recentVendors.map((vendor) => (
              <div
                key={vendor.id}
                className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800/80 flex items-center justify-between gap-3 text-xs"
              >
                <div className="truncate">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white truncate">
                      {vendor.storeName}
                    </span>
                    <Badge
                      variant={
                        vendor.status === "APPROVED"
                          ? "default"
                          : vendor.status === "PENDING"
                          ? "warning"
                          : "destructive"
                      }
                      className="text-[10px] px-2 py-0 shrink-0 whitespace-nowrap"
                    >
                      {vendor.status}
                    </Badge>
                  </div>
                  <p className="text-neutral-400 truncate mt-0.5">
                    {vendor.user.fullName} &bull; {vendor.campus.name.split(" ")[0]}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-medium text-neutral-300">
                    {vendor._count.products} Products
                  </span>
                  <p className="text-[10px] text-neutral-500">
                    {formatDate(vendor.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Products */}
        <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-400" />
              Recent Product Listings
            </h3>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {recentProducts.map((prod) => (
              <div
                key={prod.id}
                className="p-3.5 rounded-xl bg-neutral-950/60 border border-neutral-800/80 flex items-center justify-between gap-3 text-xs"
              >
                <div className="truncate">
                  <span className="font-bold text-white truncate block">
                    {prod.title}
                  </span>
                  <p className="text-neutral-400 truncate mt-0.5">
                    {prod.vendor.storeName} &bull; {prod.category.name}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-extrabold text-emerald-400">
                    ₦{prod.price.toLocaleString()}
                  </span>
                  <p className="text-[10px] text-neutral-500 uppercase">
                    {prod.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
