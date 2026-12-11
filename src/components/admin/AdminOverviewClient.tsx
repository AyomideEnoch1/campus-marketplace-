"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  Package,
  ShoppingBag,
  ArrowUpRight,
  ShieldCheck,
  Wallet,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatNGN } from "@/lib/utils";
import { AdminOverviewCharts } from "@/components/admin/AdminOverviewCharts";
import { TrafficPieChart } from "@/components/admin/TrafficPieChart";
import type { AdminOverviewPayload } from "@/lib/analytics-db";

const AUTO_REFRESH_MS = 30_000;

export function AdminOverviewClient() {
  const [data, setData] = React.useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const fetchLiveOverview = React.useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview", {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }
      const payload: AdminOverviewPayload = await res.json();
      setData(payload);
      setError(null);
    } catch {
      setError("Unable to load real-time metrics right now. Please try refreshing.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    fetchLiveOverview(false);

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchLiveOverview(false);
      }
    }, AUTO_REFRESH_MS);

    return () => clearInterval(interval);
  }, [fetchLiveOverview]);

  const lastUpdatedLabel = React.useMemo(() => {
    if (!data?.generatedAt) return null;
    try {
      return new Date(data.generatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return null;
    }
  }, [data?.generatedAt]);

  if (loading && !data) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
          <div className="space-y-2">
            <div className="h-8 w-56 rounded-lg bg-neutral-900 animate-pulse" />
            <div className="h-4 w-80 rounded-lg bg-neutral-900 animate-pulse" />
          </div>
          <div className="h-9 w-48 rounded-lg bg-neutral-900 animate-pulse" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse"
            />
          ))}
        </div>
        <div className="h-[340px] rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
        <div className="h-80 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-white">{error}</p>
        <Button
          size="sm"
          onClick={() => fetchLiveOverview(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry Live Fetch
        </Button>
      </div>
    );
  }

  if (!data) return null;

  const { kpis, analytics, traffic, recentVendors, recentProducts } = data;

  const statCards = [
    {
      label: "Gross Volume (GMV)",
      value: formatNGN(kpis.totalRevenue),
      sub:
        kpis.paidOrderCount > 0
          ? `Avg ${formatNGN(kpis.avgOrderValue)} · ${kpis.paidOrderCount} paid`
          : kpis.pendingVolume > 0
          ? `${formatNGN(kpis.pendingVolume)} unpaid pending`
          : "No settled orders yet",
      icon: Wallet,
      color: "text-emerald-400 bg-emerald-950/60 border-emerald-800/60",
    },
    {
      label: "Total Vendors",
      value: kpis.totalVendors.toLocaleString(),
      sub: `${kpis.pendingVendors} awaiting approval`,
      icon: Users,
      color: "text-blue-400 bg-blue-950/60 border-blue-800/60",
    },
    {
      label: "Active Products",
      value: kpis.publishedProducts.toLocaleString(),
      sub: `${kpis.totalProducts.toLocaleString()} total listings`,
      icon: Package,
      color: "text-amber-400 bg-amber-950/60 border-amber-800/60",
    },
    {
      label: "Order Requests",
      value: kpis.totalOrders.toLocaleString(),
      sub: `Across ${kpis.totalCampuses} active campuses`,
      icon: ShoppingBag,
      color: "text-purple-400 bg-purple-950/60 border-purple-800/60",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Platform Overview
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live{lastUpdatedLabel ? ` · ${lastUpdatedLabel}` : ""}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Real-time executive analytics, campus marketplace activity, and vendor moderation control
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => fetchLiveOverview(true)}
            disabled={refreshing}
            className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 gap-1.5 font-semibold text-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Syncing..." : "Refresh"}
          </Button>
          <Link href="/admin/users?action=add" prefetch={false}>
            <Button
              size="sm"
              variant="outline"
              className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 gap-1.5 font-bold text-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              + Add Admin
            </Button>
          </Link>
          <Link href="/admin/vendors" prefetch={false}>
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 font-bold text-xs"
            >
              Manage Vendors ({kpis.pendingVendors} Pending)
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
                <p className="text-[10px] sm:text-xs text-neutral-400 mt-0.5 sm:mt-1 truncate">
                  {stat.sub}
                </p>
              </div>
              <div
                className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 ${stat.color}`}
              >
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Executive Graphical Analytics Suite */}
      <AdminOverviewCharts data={analytics} />

      {/* Redesigned Site Traffic & Most Visited Pages */}
      <TrafficPieChart traffic={traffic} />

      {/* Two Column Section: Recent Vendors & Recent Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Vendors */}
        <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              Recently Registered Vendors
            </h3>
            <Link
              href="/admin/vendors"
              prefetch={false}
              className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentVendors.length === 0 ? (
            <p className="text-xs text-neutral-400 py-6 text-center">
              No vendors registered yet.
            </p>
          ) : (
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
                      {vendor.userFullName} &bull; {vendor.campusName.split(" ")[0]}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-medium text-neutral-300 tabular-nums">
                      {vendor.productCount} Products
                    </span>
                    <p className="text-[10px] text-neutral-500">
                      {formatDate(vendor.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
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
              prefetch={false}
              className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <p className="text-xs text-neutral-400 py-6 text-center">
              No product listings yet.
            </p>
          ) : (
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
                      {prod.vendorStoreName} &bull; {prod.categoryName}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-extrabold text-emerald-400 tabular-nums">
                      {formatNGN(prod.price)}
                    </span>
                    <p className="text-[10px] text-neutral-500 uppercase">
                      {prod.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
