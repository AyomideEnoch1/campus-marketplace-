"use client";

import * as React from "react";
import { Globe, Eye, Users, Layers, TrendingUp } from "lucide-react";
import type { AdminTrafficSummary, PageTrafficItem } from "@/lib/analytics-db";

export type { PageTrafficItem };

interface TrafficPieChartProps {
  traffic: AdminTrafficSummary;
}

type TrafficWindowKey = "24h" | "7d" | "30d";

const SLICE_COLORS = [
  "#10b981", // emerald-500
  "#3b82f6", // blue-500
  "#6366f1", // indigo-500
  "#f59e0b", // amber-500
  "#06b6d4", // cyan-500
  "#8b5cf6", // violet-500
  "#ec4899", // pink-500
  "#64748b", // slate-500
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
) {
  const sweep = Math.min(Math.max(endAngle - startAngle, 0.5), 359.99);
  const adjustedEnd = startAngle + sweep;
  const largeArc = sweep > 180 ? 1 : 0;

  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, adjustedEnd);
  const p3 = polarToCartesian(cx, cy, innerR, adjustedEnd);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

function formatRouteLabel(path: string): string {
  if (path === "/") return "Home";
  if (path === "/shop") return "Marketplace";
  if (path === "/about") return "About Us";
  if (path === "/help") return "Help & Support";
  if (path === "/vendors") return "Vendors Directory";
  if (path === "/campuses") return "Campuses";
  if (path === "/cart") return "Shopping Cart";
  if (path === "/checkout") return "Checkout";
  if (path === "/account") return "User Account";
  if (path === "/orders") return "Orders";
  if (path === "/messages") return "Messages";
  if (path === "/saved" || path === "/wishlist") return "Saved Items";
  if (path.startsWith("/product/")) return "Product Detail";
  if (path.startsWith("/store/")) return "Vendor Storefront";
  if (path.startsWith("/auth/")) return "Authentication";
  if (path.startsWith("/dashboard")) return "Vendor Dashboard";
  return path.replace(/^\//, "").replace(/-/g, " ");
}

export function TrafficPieChart({ traffic }: TrafficPieChartProps) {
  const [windowKey, setWindowKey] = React.useState<TrafficWindowKey>("30d");
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const current = traffic[windowKey];
  const { totalViews, uniqueVisitors, topPages, windowLabel } = current;

  const displayedTotal = topPages.reduce((sum, item) => sum + item.views, 0);
  const activeSlice = activeIndex !== null ? topPages[activeIndex] : null;
  const pagesPerVisitor =
    uniqueVisitors > 0 ? (totalViews / uniqueVisitors).toFixed(2) : "0.00";
  const topRoute = topPages[0] ?? null;
  const topRouteShare =
    topRoute && totalViews > 0
      ? ((topRoute.views / totalViews) * 100).toFixed(1)
      : "0.0";

  let currentAngle = 0;
  const slices = topPages.map((item, idx) => {
    const pct = displayedTotal > 0 ? (item.views / displayedTotal) * 100 : 0;
    const angle = (pct / 100) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    return {
      ...item,
      label: formatRouteLabel(item.path),
      pct,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
      pathD: describeArcSlice(110, 110, 96, 62, startAngle, endAngle),
    };
  });

  return (
    <section className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-800/60 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Site Traffic &amp; Most Visited Pages
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Verified human traffic across public marketplace routes &middot; {windowLabel}
            </p>
          </div>
        </div>

        {/* Timeframe Switcher */}
        <div className="inline-flex items-center p-1 rounded-xl bg-neutral-950 border border-neutral-800 text-xs self-start sm:self-auto">
          {(
            [
              { id: "24h", label: "24H" },
              { id: "7d", label: "7D" },
              { id: "30d", label: "30D" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setWindowKey(tab.id);
                setActiveIndex(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                windowKey === tab.id
                  ? "bg-emerald-600 text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Executive Traffic KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Page Views
            </span>
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {totalViews.toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">{windowLabel}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Unique Visitors
            </span>
            <Users className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {uniqueVisitors.toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">Distinct sessions</p>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Pages / Visitor
            </span>
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {pagesPerVisitor}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">Average browse depth</p>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Top Route
            </span>
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-base sm:text-lg font-extrabold text-white mt-1.5 truncate">
            {topRoute ? formatRouteLabel(topRoute.path) : "—"}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5 truncate tabular-nums">
            {topRoute ? `${topRoute.path} · ${topRouteShare}%` : "No visits yet"}
          </p>
        </div>
      </div>

      {/* Main Content: Precision Donut + Formal Ranked Table */}
      {slices.length === 0 ? (
        <div className="rounded-xl bg-neutral-950 border border-neutral-800 px-6 py-12 text-center space-y-2">
          <p className="text-sm font-semibold text-white">
            No human page visits recorded for {windowLabel.toLowerCase()}
          </p>
          <p className="text-xs text-neutral-400 max-w-md mx-auto">
            Live tracking is active on all public routes. Real visitor traffic and top pages will appear here automatically as users browse the marketplace.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Precision SVG Donut */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center py-2">
            <div className="relative w-52 h-52 sm:w-56 sm:h-56">
              <svg viewBox="0 0 220 220" className="w-full h-full">
                {slices.map((slice, idx) => {
                  const isActive = activeIndex === idx;
                  return (
                    <path
                      key={slice.path}
                      d={slice.pathD}
                      fill={slice.color}
                      strokeWidth="2"
                      className="stroke-neutral-900 transition-all duration-150 cursor-pointer"
                      style={{
                        opacity: activeIndex === null || isActive ? 1 : 0.35,
                        transform: isActive ? "scale(1.03)" : "scale(1)",
                        transformOrigin: "110px 110px",
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseLeave={() => setActiveIndex(null)}
                      onClick={() => setActiveIndex(isActive ? null : idx)}
                    />
                  );
                })}
              </svg>

              {/* Center Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-8 text-center">
                {activeSlice ? (
                  <>
                    <span className="text-xl font-extrabold text-white tabular-nums">
                      {((activeSlice.views / Math.max(displayedTotal, 1)) * 100).toFixed(1)}%
                    </span>
                    <span className="text-[11px] font-semibold text-neutral-300 truncate max-w-[110px] mt-0.5">
                      {formatRouteLabel(activeSlice.path)}
                    </span>
                    <span className="text-[10px] text-neutral-400 tabular-nums">
                      {activeSlice.views.toLocaleString()} views
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-extrabold text-white tabular-nums">
                      {totalViews.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-semibold text-neutral-400 mt-0.5">
                      Total Views
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Formal Ranked Route Table */}
          <div className="lg:col-span-8 rounded-xl bg-neutral-950 border border-neutral-800 overflow-hidden">
            <div className="grid grid-cols-12 gap-2 px-4 py-2.5 border-b border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              <div className="col-span-6 sm:col-span-6">Page Route</div>
              <div className="col-span-2 text-right">Views</div>
              <div className="col-span-2 text-right hidden sm:block">Unique</div>
              <div className="col-span-4 sm:col-span-2 text-right">Share</div>
            </div>

            <div className="divide-y divide-neutral-800/80">
              {slices.map((slice, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <div
                    key={slice.path}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={() => setActiveIndex(isActive ? null : idx)}
                    className={`px-4 py-3 transition-colors cursor-pointer ${
                      isActive ? "bg-neutral-800/60" : "hover:bg-neutral-900/60"
                    }`}
                  >
                    <div className="grid grid-cols-12 gap-2 items-center text-xs">
                      <div className="col-span-6 flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {slice.label}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {slice.path}
                          </p>
                        </div>
                      </div>

                      <div className="col-span-2 text-right font-bold text-white tabular-nums">
                        {slice.views.toLocaleString()}
                      </div>

                      <div className="col-span-2 text-right font-medium text-neutral-400 tabular-nums hidden sm:block">
                        {slice.uniqueVisitors.toLocaleString()}
                      </div>

                      <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-2">
                        <div className="w-12 h-1.5 rounded-full bg-neutral-800 overflow-hidden shrink-0 hidden xs:block">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(slice.pct, 4)}%`,
                              backgroundColor: slice.color,
                            }}
                          />
                        </div>
                        <span className="font-semibold text-neutral-300 tabular-nums w-11 text-right">
                          {slice.pct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
