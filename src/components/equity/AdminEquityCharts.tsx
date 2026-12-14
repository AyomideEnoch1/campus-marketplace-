"use client";

import * as React from "react";
import { PieChart, TrendingUp, Layers, Users } from "lucide-react";
import { formatEquityMoney, formatSharePrice } from "@/lib/equity-math";
import type { EquityLedgerState } from "@/lib/equity-types";

interface CapSummary {
  founderShares: number;
  investorShares: number;
  grantedOptionShares: number;
  optionPoolShares: number;
  remainingOptionPool: number;
  totalFullyDilutedShares: number;
  impliedValuation: number;
}

interface AdminEquityChartsProps {
  ledger: EquityLedgerState;
  summary: CapSummary;
}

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

function formatCompactMoney(val: number, currency: "NGN" | "USD"): string {
  const sym = currency === "USD" ? "$" : "₦";
  if (val >= 1_000_000_000) return `${sym}${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `${sym}${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${sym}${Math.round(val / 1_000)}k`;
  return `${sym}${Math.round(val)}`;
}

export function AdminEquityCharts({ ledger, summary }: AdminEquityChartsProps) {
  const [activeSliceIdx, setActiveSliceIdx] = React.useState<number | null>(null);
  const currency = ledger.setup.currency;
  const pps = ledger.setup.currentPricePerShare || 0;

  const rawBuckets = [
    {
      label: "Founders Common",
      shares: Math.max(0, summary.founderShares),
      color: "#10b981",
    },
    {
      label: "Investors",
      shares: Math.max(0, summary.investorShares),
      color: "#3b82f6",
    },
    {
      label: "Employee Grants",
      shares: Math.max(0, summary.grantedOptionShares),
      color: "#6366f1",
    },
    {
      label: "Unallocated Pool",
      shares: Math.max(0, summary.remainingOptionPool),
      color: "#f59e0b",
    },
  ].filter((b) => b.shares > 0);

  const totalForDonut = Math.max(
    1,
    rawBuckets.reduce((s, b) => s + b.shares, 0)
  );

  let currentAngle = 0;
  const slices = rawBuckets.map((b) => {
    const pct = (b.shares / totalForDonut) * 100;
    const angle = (pct / 100) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;
    return {
      ...b,
      pct,
      value: b.shares * pps,
      pathD: describeArcSlice(110, 110, 96, 62, startAngle, endAngle),
    };
  });

  const activeSlice =
    activeSliceIdx !== null ? slices[activeSliceIdx] ?? null : null;

  // Authorized & Pool utilization percentages
  const authorized = Math.max(1, ledger.setup.authorizedShares);
  const issuedPct = Math.min(
    100,
    ((summary.founderShares +
      summary.investorShares +
      summary.grantedOptionShares) /
      authorized) *
      100
  );
  const unallocatedPoolPct = Math.min(
    100 - issuedPct,
    (Math.max(0, summary.remainingOptionPool) / authorized) * 100
  );
  const poolUsedPct =
    summary.optionPoolShares > 0
      ? (summary.grantedOptionShares / summary.optionPoolShares) * 100
      : 0;

  // Funding rounds chronological progression
  const sortedRounds = ledger.rounds
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const baseShares =
    Math.max(0, ledger.setup.founderCommonShares) +
    Math.max(0, ledger.setup.optionPoolShares);

  let runningShares = baseShares;
  const roundPoints = sortedRounds.map((r) => {
    runningShares += Math.max(0, r.newSharesIssued);
    return {
      id: r.id,
      name: r.name,
      date: r.date,
      raised: r.amountRaised,
      pps: r.pricePerShare,
      postValuation: runningShares * (r.pricePerShare || pps),
      status: r.status,
    };
  });

  // Top stakeholders bar chart (Investors + Employees)
  const stakeholders = [
    ...ledger.investors.map((inv) => ({
      id: inv.id,
      name: inv.name,
      role: "Investor",
      shares: inv.shares,
      status: inv.status,
      color: "#3b82f6",
    })),
    ...ledger.employees.map((emp) => ({
      id: emp.id,
      name: emp.name,
      role: emp.grantType,
      shares: emp.shares,
      status: emp.status,
      color: "#6366f1",
    })),
  ]
    .sort((a, b) => b.shares - a.shares)
    .slice(0, 6);

  const maxStakeholderShares = Math.max(
    1,
    ...stakeholders.map((s) => s.shares)
  );

  // SVG dimensions for Round Progression Chart
  const RW = 560;
  const RH = 210;
  const RPAD_L = 54;
  const RPAD_R = 18;
  const RPAD_T = 22;
  const RPAD_B = 34;
  const rPlotW = RW - RPAD_L - RPAD_R;
  const rPlotH = RH - RPAD_T - RPAD_B;
  const maxRoundVal = Math.max(
    1,
    ...roundPoints.map((p) => Math.max(p.postValuation, p.raised))
  );

  return (
    <div className="space-y-6">
      {/* Row 1: Ownership Donut + Share Capacity & Pool Utilization */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Fully Diluted Ownership Breakdown Donut */}
        <section className="xl:col-span-7 rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-neutral-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-950/60 border border-emerald-800/60 flex items-center justify-center text-emerald-400">
                <PieChart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  Fully Diluted Ownership Breakdown
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Interactive cap table distribution across all share buckets
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            {/* Precision SVG Donut */}
            <div className="sm:col-span-5 flex justify-center">
              <div className="relative w-48 h-48 sm:w-52 sm:h-52">
                <svg viewBox="0 0 220 220" className="w-full h-full">
                  {slices.map((s, idx) => {
                    const isActive = activeSliceIdx === idx;
                    return (
                      <path
                        key={s.label}
                        d={s.pathD}
                        fill={s.color}
                        strokeWidth="2"
                        className="stroke-neutral-900 transition-all duration-150 cursor-pointer"
                        style={{
                          opacity:
                            activeSliceIdx === null || isActive ? 1 : 0.35,
                          transform: isActive ? "scale(1.03)" : "scale(1)",
                          transformOrigin: "110px 110px",
                        }}
                        onMouseEnter={() => setActiveSliceIdx(idx)}
                        onMouseLeave={() => setActiveSliceIdx(null)}
                        onClick={() =>
                          setActiveSliceIdx(isActive ? null : idx)
                        }
                      />
                    );
                  })}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-6 text-center">
                  {activeSlice ? (
                    <>
                      <span className="text-xl font-extrabold text-white tabular-nums">
                        {activeSlice.pct.toFixed(1)}%
                      </span>
                      <span className="text-[11px] font-semibold text-neutral-300 truncate max-w-[115px] mt-0.5">
                        {activeSlice.label}
                      </span>
                      <span className="text-[10px] text-neutral-400 tabular-nums">
                        {formatCompactMoney(activeSlice.value, currency)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-lg font-extrabold text-white tabular-nums">
                        {formatCompactMoney(summary.impliedValuation, currency)}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mt-0.5">
                        Implied Value
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Formal Ledger Breakdown */}
            <div className="sm:col-span-7 space-y-2.5">
              {slices.map((s, idx) => {
                const isActive = activeSliceIdx === idx;
                return (
                  <div
                    key={s.label}
                    onMouseEnter={() => setActiveSliceIdx(idx)}
                    onMouseLeave={() => setActiveSliceIdx(null)}
                    onClick={() => setActiveSliceIdx(isActive ? null : idx)}
                    className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-neutral-800/70 border-neutral-700"
                        : "bg-neutral-950 border-neutral-800 hover:border-neutral-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: s.color }}
                        />
                        <span className="font-semibold text-white truncate">
                          {s.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="font-bold text-white">
                          {s.pct.toFixed(2)}%
                        </span>
                        <span className="text-neutral-400 text-[11px]">
                          {s.shares.toLocaleString()} sh
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(s.pct, 2)}%`,
                          backgroundColor: s.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Share Capacity & Option Pool Utilization */}
        <section className="xl:col-span-5 rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-neutral-800">
            <div className="w-9 h-9 rounded-xl bg-indigo-950/60 border border-indigo-800/60 flex items-center justify-center text-indigo-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Authorized &amp; Option Pool Capacity
              </h2>
              <p className="text-[11px] text-neutral-400">
                Real-time share headroom and pool allocation health
              </p>
            </div>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center">
            {/* Authorized Shares Stacked Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-300">
                  Authorized Share Utilization
                </span>
                <span className="font-bold text-white tabular-nums">
                  {(
                    (summary.totalFullyDilutedShares / authorized) *
                    100
                  ).toFixed(1)}
                  %
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-neutral-950 border border-neutral-800 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${issuedPct}%` }}
                  title="Issued Shares"
                />
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${unallocatedPoolPct}%` }}
                  title="Reserved Option Pool"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400 tabular-nums">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Issued:{" "}
                  {(
                    summary.founderShares +
                    summary.investorShares +
                    summary.grantedOptionShares
                  ).toLocaleString()}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Pool Free: {Math.max(0, summary.remainingOptionPool).toLocaleString()}
                </span>
                <span>
                  Unissued:{" "}
                  {Math.max(
                    0,
                    ledger.setup.authorizedShares -
                      summary.totalFullyDilutedShares
                  ).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Option Pool Allocation Gauge */}
            <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-300">
                  Employee Option Pool Granted
                </span>
                <span
                  className={`font-extrabold tabular-nums ${
                    poolUsedPct > 100
                      ? "text-rose-400"
                      : poolUsedPct > 85
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }`}
                >
                  {poolUsedPct.toFixed(1)}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    poolUsedPct > 100
                      ? "bg-rose-500"
                      : poolUsedPct > 85
                      ? "bg-amber-500"
                      : "bg-indigo-500"
                  }`}
                  style={{ width: `${Math.min(100, poolUsedPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-neutral-400 tabular-nums">
                <span>
                  Granted: {summary.grantedOptionShares.toLocaleString()}
                </span>
                <span>Pool: {summary.optionPoolShares.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: Valuation & Round Progression + Top Stakeholders */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Round Valuation & Capital Raised Chart */}
        <section className="xl:col-span-7 rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-neutral-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-950/60 border border-blue-800/60 flex items-center justify-center text-blue-400">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  Valuation &amp; Capital Raised by Round
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Post-money implied valuation vs. capital raised across recorded rounds
                </p>
              </div>
            </div>
          </div>

          {roundPoints.length === 0 ? (
            <div className="rounded-xl bg-neutral-950 border border-neutral-800 py-12 px-4 text-center space-y-1.5">
              <p className="text-xs font-semibold text-white">
                No funding rounds recorded yet
              </p>
              <p className="text-[11px] text-neutral-400 max-w-sm mx-auto">
                Add funding rounds in the Rounds tab to visualize post-money valuation growth and capital raised over time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-full">
                <svg
                  viewBox={`0 0 ${RW} ${RH}`}
                  className="w-full h-auto block select-none"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = RPAD_T + rPlotH - ratio * rPlotH;
                    return (
                      <g key={ratio}>
                        <line
                          x1={RPAD_L}
                          y1={y}
                          x2={RW - RPAD_R}
                          y2={y}
                          className="stroke-neutral-800"
                          strokeWidth="1"
                          strokeDasharray={ratio === 0 ? undefined : "3 4"}
                        />
                        <text
                          x={RPAD_L - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          className="fill-neutral-500 text-[10px] font-medium"
                        >
                          {formatCompactMoney(maxRoundVal * ratio, currency)}
                        </text>
                      </g>
                    );
                  })}

                  {roundPoints.map((pt, idx) => {
                    const slotW = rPlotW / Math.max(roundPoints.length, 1);
                    const centerX = RPAD_L + slotW * idx + slotW / 2;
                    const barW = Math.min(34, slotW * 0.28);
                    const valH = (pt.postValuation / maxRoundVal) * rPlotH;
                    const raisedH = (pt.raised / maxRoundVal) * rPlotH;

                    return (
                      <g key={pt.id}>
                        <rect
                          x={centerX - barW - 2}
                          y={RPAD_T + rPlotH - valH}
                          width={barW}
                          height={Math.max(2, valH)}
                          rx="4"
                          fill="#10b981"
                          opacity="0.9"
                        />
                        <rect
                          x={centerX + 2}
                          y={RPAD_T + rPlotH - raisedH}
                          width={barW}
                          height={Math.max(2, raisedH)}
                          rx="4"
                          fill="#3b82f6"
                          opacity="0.9"
                        />
                        <text
                          x={centerX}
                          y={RH - 10}
                          textAnchor="middle"
                          className="fill-neutral-500 text-[10px] font-semibold"
                        >
                          {pt.name.slice(0, 12)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400 px-1">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    Post-Money Valuation
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                    Capital Raised
                  </span>
                </div>
                <span className="tabular-nums">
                  Current Share Price:{" "}
                  <strong className="text-white">
                    {formatSharePrice(pps, currency)}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Top Stakeholders Bar Comparison */}
        <section className="xl:col-span-5 rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-4 border-b border-neutral-800">
            <div className="w-9 h-9 rounded-xl bg-purple-950/60 border border-purple-800/60 flex items-center justify-center text-purple-400">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Stakeholder Share Allocation
              </h2>
              <p className="text-[11px] text-neutral-400">
                Top investors and employee grant holders
              </p>
            </div>
          </div>

          {stakeholders.length === 0 ? (
            <div className="rounded-xl bg-neutral-950 border border-neutral-800 py-12 px-4 text-center space-y-1.5">
              <p className="text-xs font-semibold text-white">
                No investors or employee grants yet
              </p>
              <p className="text-[11px] text-neutral-400">
                Add records in the Investors or Employees tab to compare ownership bars here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {stakeholders.map((st) => {
                const stakePct =
                  summary.totalFullyDilutedShares > 0
                    ? (st.shares / summary.totalFullyDilutedShares) * 100
                    : 0;
                const barWidth = (st.shares / maxStakeholderShares) * 100;
                return (
                  <div key={st.id} className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: st.color }}
                        />
                        <span className="font-semibold text-white truncate">
                          {st.name}
                        </span>
                        <span className="text-[10px] text-neutral-500 uppercase">
                          {st.role}
                        </span>
                      </div>
                      <span className="font-bold text-neutral-200 tabular-nums shrink-0">
                        {stakePct.toFixed(2)}%{" "}
                        <span className="text-neutral-500 font-normal">
                          ({formatEquityMoney(st.shares * pps, currency)})
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-neutral-950 border border-neutral-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(barWidth, 4)}%`,
                          backgroundColor: st.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
