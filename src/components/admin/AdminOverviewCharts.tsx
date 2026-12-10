"use client";

import * as React from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  MapPin,
  Store,
  Package,
  Users,
  ShoppingBag,
} from "lucide-react";
import { formatNGN } from "@/lib/utils";

export interface DailyMetricPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "Dec 04"
  orders: number;
  revenue: number;
  signups: number;
}

export interface OrderStatusSummary {
  status: string;
  count: number;
  revenue: number;
}

export interface CampusPerformanceItem {
  id: string;
  name: string;
  slug: string;
  vendors: number;
  products: number;
}

export interface AdminAnalyticsData {
  dailySeries: DailyMetricPoint[]; // 30 days chronological
  orderStatuses: OrderStatusSummary[];
  totalRevenue: number;
  avgOrderValue: number;
  campuses: CampusPerformanceItem[];
  vendorBreakdown: {
    approved: number;
    pending: number;
    other: number;
    student: number;
    nonStudent: number;
  };
  productBreakdown: {
    published: number;
    draft: number;
    flaggedOrHidden: number;
  };
  userBreakdown: {
    total: number;
    buyers: number;
    vendors: number;
    ambassadors: number;
    last30Days: number;
  };
}

type RangeOption = 7 | 14 | 30;
type MetricKey = "revenue" | "orders" | "signups";

function formatCompactAxis(val: number, isCurrency: boolean): string {
  if (isCurrency) {
    if (val >= 1_000_000) return `₦${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `₦${Math.round(val / 1_000)}k`;
    return `₦${Math.round(val)}`;
  }
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k`;
  return String(Math.round(val));
}

const ORDER_STATUS_META: Record<
  string,
  { label: string; barColor: string; dotColor: string }
> = {
  DELIVERED: {
    label: "Delivered",
    barColor: "#10b981",
    dotColor: "bg-emerald-500",
  },
  CONFIRMED: {
    label: "Confirmed",
    barColor: "#3b82f6",
    dotColor: "bg-blue-500",
  },
  PENDING: {
    label: "Pending",
    barColor: "#f59e0b",
    dotColor: "bg-amber-500",
  },
  CANCELLED: {
    label: "Cancelled",
    barColor: "#f43f5e",
    dotColor: "bg-rose-500",
  },
};

export function AdminOverviewCharts({ data }: { data: AdminAnalyticsData }) {
  const [range, setRange] = React.useState<RangeOption>(30);
  const [metric, setMetric] = React.useState<MetricKey>("revenue");
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const series = React.useMemo(() => {
    const all = data.dailySeries || [];
    return all.slice(-range);
  }, [data.dailySeries, range]);

  const metricMeta: Record<
    MetricKey,
    { label: string; stroke: string; fillId: string; isCurrency: boolean }
  > = {
    revenue: {
      label: "Gross Volume (GMV)",
      stroke: "#10b981",
      fillId: "adminAreaEmerald",
      isCurrency: true,
    },
    orders: {
      label: "Order Volume",
      stroke: "#3b82f6",
      fillId: "adminAreaBlue",
      isCurrency: false,
    },
    signups: {
      label: "New Signups",
      stroke: "#a855f7",
      fillId: "adminAreaPurple",
      isCurrency: false,
    },
  };

  const activeMeta = metricMeta[metric];

  // Period totals & delta comparison (current half vs previous half of selected window)
  const { windowTotal, deltaPercent } = React.useMemo(() => {
    const values = series.map((d) => d[metric]);
    const total = values.reduce((acc, v) => acc + v, 0);
    const half = Math.max(1, Math.floor(values.length / 2));
    const prevSum = values.slice(0, half).reduce((a, b) => a + b, 0);
    const currSum = values.slice(half).reduce((a, b) => a + b, 0);
    let delta = 0;
    if (prevSum > 0) {
      delta = ((currSum - prevSum) / prevSum) * 100;
    } else if (currSum > 0) {
      delta = 100;
    }
    return { windowTotal: total, deltaPercent: delta };
  }, [series, metric]);

  // SVG Chart geometry
  const W = 760;
  const H = 230;
  const PAD_L = 56;
  const PAD_R = 16;
  const PAD_T = 18;
  const PAD_B = 30;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const maxVal = React.useMemo(() => {
    const rawMax = Math.max(...series.map((d) => d[metric]), 0);
    if (rawMax <= 0) return activeMeta.isCurrency ? 10000 : 10;
    // Nice rounded ceiling
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    return Math.ceil((rawMax * 1.15) / magnitude) * magnitude;
  }, [series, metric, activeMeta.isCurrency]);

  const points = React.useMemo(() => {
    if (series.length === 0) return [];
    return series.map((d, idx) => {
      const x =
        series.length === 1
          ? PAD_L + plotW / 2
          : PAD_L + (idx / (series.length - 1)) * plotW;
      const y = PAD_T + plotH - (d[metric] / maxVal) * plotH;
      return { x, y, item: d };
    });
  }, [series, metric, maxVal, plotW, plotH]);

  const linePath = React.useMemo(() => {
    if (points.length === 0) return "";
    return points
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
  }, [points]);

  const areaPath = React.useMemo(() => {
    if (points.length === 0) return "";
    const first = points[0];
    const last = points[points.length - 1];
    const baseY = PAD_T + plotH;
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [points, linePath, plotH]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const xTickStep = range === 7 ? 1 : range === 14 ? 2 : 5;
  const activePoint =
    hoveredIdx !== null && points[hoveredIdx] ? points[hoveredIdx] : null;

  // Order fulfillment totals
  const totalOrdersCount = data.orderStatuses.reduce((a, b) => a + b.count, 0);
  const deliveredCount =
    data.orderStatuses.find((s) => s.status === "DELIVERED")?.count || 0;
  const fulfillmentRate =
    totalOrdersCount > 0
      ? ((deliveredCount / totalOrdersCount) * 100).toFixed(1)
      : "0.0";

  // Campus bar scale
  const maxCampusMetric = Math.max(
    ...data.campuses.map((c) => Math.max(c.products, c.vendors)),
    1
  );

  // Vendor & Product totals
  const totalVendorsCount =
    data.vendorBreakdown.approved +
    data.vendorBreakdown.pending +
    data.vendorBreakdown.other;
  const totalProductsCount =
    data.productBreakdown.published +
    data.productBreakdown.draft +
    data.productBreakdown.flaggedOrHidden;

  return (
    <div className="space-y-6">
      {/* ================================================================== */}
      {/* 1. PRIMARY EXECUTIVE TIME-SERIES CHART (GMV / ORDERS / SIGNUPS)    */}
      {/* ================================================================== */}
      <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-5">
        {/* Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Platform Performance Trend
              </h2>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums tracking-tight">
                {activeMeta.isCurrency
                  ? formatNGN(windowTotal)
                  : windowTotal.toLocaleString()}
              </span>
              <span className="text-xs text-neutral-400">
                {activeMeta.label} · Last {range} days
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                  deltaPercent > 0
                    ? "bg-emerald-950/60 text-emerald-400 border-emerald-800/60"
                    : deltaPercent < 0
                    ? "bg-rose-950/60 text-rose-400 border-rose-800/60"
                    : "bg-neutral-800 text-neutral-400 border-neutral-700"
                }`}
              >
                {deltaPercent > 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : deltaPercent < 0 ? (
                  <TrendingDown className="w-3 h-3" />
                ) : (
                  <Minus className="w-3 h-3" />
                )}
                {deltaPercent > 0 ? "+" : ""}
                {deltaPercent.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-neutral-950 border border-neutral-800 text-xs">
              {(
                [
                  { id: "revenue", label: "GMV (₦)" },
                  { id: "orders", label: "Orders" },
                  { id: "signups", label: "Signups" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMetric(m.id);
                    setHoveredIdx(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    metric === m.id
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Timeframe Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-neutral-950 border border-neutral-800 text-xs">
              {([7, 14, 30] as RangeOption[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRange(r);
                    setHoveredIdx(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    range === r
                      ? "bg-neutral-800 text-white"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {r}D
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Hover Readout Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-xs">
          {activePoint ? (
            <>
              <span className="font-bold text-white">
                {activePoint.item.label} ({activePoint.item.date})
              </span>
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span className="text-neutral-400">
                  GMV:{" "}
                  <strong className="text-emerald-400">
                    {formatNGN(activePoint.item.revenue)}
                  </strong>
                </span>
                <span className="text-neutral-400">
                  Orders:{" "}
                  <strong className="text-blue-400">
                    {activePoint.item.orders}
                  </strong>
                </span>
                <span className="text-neutral-400">
                  Signups:{" "}
                  <strong className="text-purple-400">
                    {activePoint.item.signups}
                  </strong>
                </span>
              </div>
            </>
          ) : (
            <span className="text-neutral-400">
              Hover or tap any day along the chart to inspect exact GMV, order count, and user signups.
            </span>
          )}
        </div>

        {/* Responsive SVG Area Chart */}
        <div className="w-full overflow-x-auto no-scrollbar">
          <div className="min-w-[520px]">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-auto block select-none"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="adminAreaEmerald" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="adminAreaBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="adminAreaPurple" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Y-Axis Labels */}
              {yTicks.map((ratio) => {
                const y = PAD_T + plotH - ratio * plotH;
                const val = maxVal * ratio;
                return (
                  <g key={ratio}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={W - PAD_R}
                      y2={y}
                      className="stroke-neutral-800"
                      strokeWidth="1"
                      strokeDasharray={ratio === 0 ? undefined : "3 4"}
                    />
                    <text
                      x={PAD_L - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-neutral-500 text-[10px] font-medium"
                    >
                      {formatCompactAxis(val, activeMeta.isCurrency)}
                    </text>
                  </g>
                );
              })}

              {/* Area Fill */}
              {areaPath && (
                <path d={areaPath} fill={`url(#${activeMeta.fillId})`} />
              )}

              {/* Trend Line */}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke={activeMeta.stroke}
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Active Crosshair */}
              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={PAD_T}
                  x2={activePoint.x}
                  y2={PAD_T + plotH}
                  stroke={activeMeta.stroke}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  opacity="0.7"
                />
              )}

              {/* Interactive Hit Zones & Data Nodes */}
              {points.map((p, idx) => {
                const isActive = hoveredIdx === idx;
                const sliceW = plotW / Math.max(points.length, 1);
                return (
                  <g key={p.item.date}>
                    <rect
                      x={Math.max(PAD_L, p.x - sliceW / 2)}
                      y={PAD_T}
                      width={sliceW}
                      height={plotH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onClick={() => setHoveredIdx(idx)}
                    />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isActive ? 5 : range <= 14 ? 3 : 2}
                      fill={activeMeta.stroke}
                      className={isActive ? "stroke-neutral-900" : ""}
                      strokeWidth={isActive ? 2 : 0}
                    />
                  </g>
                );
              })}

              {/* X-Axis Date Labels */}
              {points.map((p, idx) => {
                const showLabel =
                  idx === 0 ||
                  idx === points.length - 1 ||
                  idx % xTickStep === 0;
                if (!showLabel) return null;
                return (
                  <text
                    key={`x-${p.item.date}`}
                    x={p.x}
                    y={H - 8}
                    textAnchor={
                      idx === 0
                        ? "start"
                        : idx === points.length - 1
                        ? "end"
                        : "middle"
                    }
                    className="fill-neutral-500 text-[10px] font-medium"
                  >
                    {p.item.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* 2. TWO-COLUMN OPERATIONAL BREAKDOWN (ORDERS & CAMPUSES)            */}
      {/* ================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Order Status & Revenue Breakdown */}
        <div className="lg:col-span-6 rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-neutral-800">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-blue-400" />
                Order Fulfillment Breakdown
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Distribution of orders and gross merchandise value by status
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                Fulfillment Rate
              </p>
              <p className="text-lg font-extrabold text-emerald-400">
                {fulfillmentRate}%
              </p>
            </div>
          </div>

          {/* Segmented Horizontal Stacked Bar */}
          <div className="space-y-2">
            <div className="h-3 w-full rounded-full bg-neutral-950 border border-neutral-800 overflow-hidden flex">
              {totalOrdersCount > 0 ? (
                data.orderStatuses.map((item) => {
                  const pct = (item.count / totalOrdersCount) * 100;
                  if (pct <= 0) return null;
                  const meta = ORDER_STATUS_META[item.status] || {
                    label: item.status,
                    barColor: "#64748b",
                    dotColor: "bg-neutral-500",
                  };
                  return (
                    <div
                      key={item.status}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta.barColor,
                      }}
                      title={`${meta.label}: ${item.count} (${pct.toFixed(1)}%)`}
                      className="h-full transition-all duration-300"
                    />
                  );
                })
              ) : (
                <div className="w-full h-full bg-neutral-800" />
              )}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-400 tabular-nums">
              <span>Total GMV: {formatNGN(data.totalRevenue)}</span>
              <span>Avg. Order: {formatNGN(data.avgOrderValue)}</span>
            </div>
          </div>

          {/* Status Ledger Table */}
          <div className="divide-y divide-neutral-800 border-t border-neutral-800">
            {data.orderStatuses.map((item) => {
              const pct =
                totalOrdersCount > 0
                  ? ((item.count / totalOrdersCount) * 100).toFixed(1)
                  : "0.0";
              const meta = ORDER_STATUS_META[item.status] || {
                label: item.status,
                barColor: "#64748b",
                dotColor: "bg-neutral-500",
              };
              return (
                <div
                  key={item.status}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotColor}`}
                    />
                    <span className="font-semibold text-white">
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-neutral-400">
                      {item.count.toLocaleString()} orders ({pct}%)
                    </span>
                    <span className="font-bold text-white min-w-[82px] text-right">
                      {formatNGN(item.revenue)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Campus Performance Horizontal Bar Chart */}
        <div className="lg:col-span-6 rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-neutral-800">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-400" />
                Campus Activity Comparison
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Active vendors and published products per university hub
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                Products
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                Vendors
              </span>
            </div>
          </div>

          {data.campuses.length === 0 ? (
            <p className="text-xs text-neutral-500 py-10 text-center">
              No active campuses configured yet.
            </p>
          ) : (
            <div className="space-y-4">
              {data.campuses.slice(0, 6).map((campus) => {
                const productPct = Math.max(
                  campus.products > 0 ? 4 : 0,
                  (campus.products / maxCampusMetric) * 100
                );
                const vendorPct = Math.max(
                  campus.vendors > 0 ? 4 : 0,
                  (campus.vendors / maxCampusMetric) * 100
                );
                return (
                  <div key={campus.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white truncate">
                        {campus.name}
                      </span>
                      <span className="text-[11px] text-neutral-400 tabular-nums shrink-0">
                        {campus.products} items · {campus.vendors} stores
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full bg-neutral-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${productPct}%` }}
                        />
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-500"
                          style={{ width: `${vendorPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* 3. THREE-COLUMN MARKETPLACE HEALTH COMPOSITION                     */}
      {/* ================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {/* Vendor Composition */}
        <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-emerald-400" />
              Vendor Composition
            </h4>
            <span className="text-sm font-extrabold text-white tabular-nums">
              {totalVendorsCount}
            </span>
          </div>

          <div className="space-y-2.5 text-xs tabular-nums">
            {[
              {
                label: "Approved Stores",
                val: data.vendorBreakdown.approved,
                color: "bg-emerald-500",
              },
              {
                label: "Pending Review",
                val: data.vendorBreakdown.pending,
                color: "bg-amber-500",
              },
              {
                label: "Student Vendors",
                val: data.vendorBreakdown.student,
                color: "bg-blue-500",
              },
              {
                label: "Non-Student Vendors",
                val: data.vendorBreakdown.nonStudent,
                color: "bg-purple-500",
              },
            ].map((row) => {
              const pct =
                totalVendorsCount > 0 ? (row.val / totalVendorsCount) * 100 : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-300">{row.label}</span>
                    <span className="font-bold text-white">
                      {row.val}{" "}
                      <span className="text-neutral-500 font-normal">
                        ({pct.toFixed(0)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Catalog Health */}
        <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-blue-400" />
              Catalog Health
            </h4>
            <span className="text-sm font-extrabold text-white tabular-nums">
              {totalProductsCount}
            </span>
          </div>

          <div className="space-y-2.5 text-xs tabular-nums">
            {[
              {
                label: "Published Listings",
                val: data.productBreakdown.published,
                color: "bg-emerald-500",
              },
              {
                label: "Draft Listings",
                val: data.productBreakdown.draft,
                color: "bg-amber-500",
              },
              {
                label: "Hidden / Flagged",
                val: data.productBreakdown.flaggedOrHidden,
                color: "bg-rose-500",
              },
            ].map((row) => {
              const pct =
                totalProductsCount > 0
                  ? (row.val / totalProductsCount) * 100
                  : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-300">{row.label}</span>
                    <span className="font-bold text-white">
                      {row.val}{" "}
                      <span className="text-neutral-500 font-normal">
                        ({pct.toFixed(0)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
              <span>Avg. Listings / Approved Store</span>
              <span className="font-bold text-white">
                {data.vendorBreakdown.approved > 0
                  ? (
                      data.productBreakdown.published /
                      data.vendorBreakdown.approved
                    ).toFixed(1)
                  : "0.0"}
              </span>
            </div>
          </div>
        </div>

        {/* User Base & Growth */}
        <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-purple-400" />
              Registered Users
            </h4>
            <span className="text-sm font-extrabold text-white tabular-nums">
              {data.userBreakdown.total.toLocaleString()}
            </span>
          </div>

          <div className="space-y-2.5 text-xs tabular-nums">
            {[
              {
                label: "Buyers",
                val: data.userBreakdown.buyers,
                color: "bg-emerald-500",
              },
              {
                label: "Vendors",
                val: data.userBreakdown.vendors,
                color: "bg-blue-500",
              },
              {
                label: "Ambassadors",
                val: data.userBreakdown.ambassadors,
                color: "bg-amber-500",
              },
            ].map((row) => {
              const pct =
                data.userBreakdown.total > 0
                  ? (row.val / data.userBreakdown.total) * 100
                  : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-300">{row.label}</span>
                    <span className="font-bold text-white">
                      {row.val.toLocaleString()}{" "}
                      <span className="text-neutral-500 font-normal">
                        ({pct.toFixed(0)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
              <span>New Users (Last 30 Days)</span>
              <span className="font-bold text-emerald-400">
                +{data.userBreakdown.last30Days.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
