"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Lock,
  Mail,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";

interface InvestorReturnPreviewClientProps {
  liveStats: {
    campuses: number;
    vendors: number;
    products: number;
  };
}

type Currency = "NGN" | "USD";

function formatMoney(val: number, currency: Currency): string {
  const sym = currency === "USD" ? "$" : "₦";
  const safe = Number.isFinite(val) ? val : 0;
  if (safe >= 1_000_000_000) return `${sym}${(safe / 1_000_000_000).toFixed(2)}B`;
  if (safe >= 1_000_000) return `${sym}${(safe / 1_000_000).toFixed(2)}M`;
  if (safe >= 1_000) return `${sym}${Math.round(safe / 1_000).toLocaleString()}k`;
  return `${sym}${Math.round(safe).toLocaleString()}`;
}

function formatAxis(val: number, currency: Currency): string {
  const sym = currency === "USD" ? "$" : "₦";
  if (val >= 1_000_000_000) return `${sym}${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `${sym}${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${sym}${Math.round(val / 1_000)}k`;
  return `${sym}${Math.round(val)}`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(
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

const CURRENCY_CONFIG: Record<
  Currency,
  {
    defaultTicket: number;
    minTicket: number;
    maxTicket: number;
    ticketStep: number;
    ticketPresets: Array<{ label: string; value: number }>;
    defaultPreMoney: number;
    minPreMoney: number;
    maxPreMoney: number;
    preMoneyStep: number;
  }
> = {
  NGN: {
    defaultTicket: 25_000_000,
    minTicket: 1_000_000,
    maxTicket: 250_000_000,
    ticketStep: 1_000_000,
    ticketPresets: [
      { label: "₦5M", value: 5_000_000 },
      { label: "₦15M", value: 15_000_000 },
      { label: "₦25M", value: 25_000_000 },
      { label: "₦50M", value: 50_000_000 },
      { label: "₦100M", value: 100_000_000 },
    ],
    defaultPreMoney: 250_000_000,
    minPreMoney: 50_000_000,
    maxPreMoney: 2_000_000_000,
    preMoneyStep: 25_000_000,
  },
  USD: {
    defaultTicket: 25_000,
    minTicket: 5_000,
    maxTicket: 500_000,
    ticketStep: 5_000,
    ticketPresets: [
      { label: "$10k", value: 10_000 },
      { label: "$25k", value: 25_000 },
      { label: "$50k", value: 50_000 },
      { label: "$100k", value: 100_000 },
      { label: "$250k", value: 250_000 },
    ],
    defaultPreMoney: 300_000,
    minPreMoney: 100_000,
    maxPreMoney: 5_000_000,
    preMoneyStep: 50_000,
  },
};

export function InvestorReturnPreviewClient({
  liveStats,
}: InvestorReturnPreviewClientProps) {
  const [currency, setCurrency] = React.useState<Currency>("NGN");
  const [ticket, setTicket] = React.useState<number>(
    CURRENCY_CONFIG.NGN.defaultTicket
  );
  const [preMoney, setPreMoney] = React.useState<number>(
    CURRENCY_CONFIG.NGN.defaultPreMoney
  );
  const [exitMultiple, setExitMultiple] = React.useState<number>(10); // 10x post-money
  const [dilutionPct, setDilutionPct] = React.useState<number>(20); // 20% future dilution
  const [prefMultiple, setPrefMultiple] = React.useState<number>(1); // 1x liquidation pref
  const [hoveredYear, setHoveredYear] = React.useState<number | null>(null);

  const cfg = CURRENCY_CONFIG[currency];

  const switchCurrency = (next: Currency) => {
    if (next === currency) return;
    setCurrency(next);
    setTicket(CURRENCY_CONFIG[next].defaultTicket);
    setPreMoney(CURRENCY_CONFIG[next].defaultPreMoney);
  };

  // Core return math
  const postMoney = preMoney + ticket;
  const entryStakePct = postMoney > 0 ? (ticket / postMoney) * 100 : 0;
  const exitStakePct = entryStakePct * (1 - dilutionPct / 100);
  const exitValuation = postMoney * exitMultiple;

  const computePayoutForMultiple = React.useCallback(
    (mult: number) => {
      const valAtExit = postMoney * mult;
      const proRata = valAtExit * (exitStakePct / 100);
      const prefFloor = Math.min(valAtExit, ticket * prefMultiple);
      return Math.max(proRata, prefFloor);
    },
    [postMoney, exitStakePct, ticket, prefMultiple]
  );

  const projectedPayout = computePayoutForMultiple(exitMultiple);
  const netGain = Math.max(0, projectedPayout - ticket);
  const moic = ticket > 0 ? projectedPayout / ticket : 0;
  const irr5Yr = moic > 0 ? (Math.pow(moic, 1 / 5) - 1) * 100 : 0;
  const prefFloorVal = ticket * prefMultiple;

  // 5-Year Trajectory Points (Year 0 -> Year 5)
  const years = [0, 1, 2, 3, 4, 5];
  const trajectory = years.map((yr) => {
    const progress = yr / 5;
    // Compounding growth curve (smooth exponential ramp)
    const targetVal =
      ticket * Math.pow(Math.max(1, moic), progress);
    const conservativeMoic = Math.max(
      1,
      computePayoutForMultiple(3) / Math.max(1, ticket)
    );
    const upsideMoic = Math.max(
      1,
      computePayoutForMultiple(15) / Math.max(1, ticket)
    );
    return {
      year: yr,
      label: yr === 0 ? "Entry" : `Yr ${yr}`,
      conservative: ticket * Math.pow(conservativeMoic, progress),
      target: targetVal,
      upside: ticket * Math.pow(upsideMoic, progress),
    };
  });

  // SVG Trajectory Geometry
  const TW = 600;
  const TH = 225;
  const TPAD_L = 58;
  const TPAD_R = 20;
  const TPAD_T = 20;
  const TPAD_B = 30;
  const tPlotW = TW - TPAD_L - TPAD_R;
  const tPlotH = TH - TPAD_T - TPAD_B;
  const maxTrajVal = Math.max(
    1,
    ...trajectory.map((t) => Math.max(t.upside, t.target, t.conservative))
  );

  const xForYr = (yr: number) => TPAD_L + (yr / 5) * tPlotW;
  const yForVal = (v: number) => TPAD_T + tPlotH - (v / maxTrajVal) * tPlotH;

  const buildPath = (key: "conservative" | "target" | "upside") =>
    trajectory
      .map(
        (pt, i) =>
          `${i === 0 ? "M" : "L"} ${xForYr(pt.year).toFixed(1)} ${yForVal(pt[key]).toFixed(1)}`
      )
      .join(" ");

  const targetLineD = buildPath("target");
  const targetAreaD = `${targetLineD} L ${xForYr(5).toFixed(1)} ${(TPAD_T + tPlotH).toFixed(1)} L ${xForYr(0).toFixed(1)} ${(TPAD_T + tPlotH).toFixed(1)} Z`;

  // Exit Multiples Comparison Bars
  const exitMultiples = [2, 5, 10, 15, 25];
  const exitBars = exitMultiples.map((m) => {
    const payout = computePayoutForMultiple(m);
    return {
      mult: m,
      exitVal: postMoney * m,
      payout,
      moic: ticket > 0 ? payout / ticket : 0,
    };
  });
  const maxBarPayout = Math.max(1, ...exitBars.map((b) => b.payout));

  // Donut Arcs (Entry Stake vs Diluted Loss vs Rest of Cap Table)
  const exitAngle = (Math.min(exitStakePct, 99) / 100) * 360;
  const dilutionAngle =
    (Math.min(Math.max(0, entryStakePct - exitStakePct), 99 - exitStakePct) /
      100) *
    360;
  const remainingAngle = Math.max(0.5, 360 - exitAngle - dilutionAngle);

  const activeYrData =
    hoveredYear !== null ? trajectory[hoveredYear] : trajectory[5];

  return (
    <div className="min-h-screen bg-[#070B09] text-white font-sans pb-16">
      {/* Compact Executive Top Strip */}
      <section className="border-b border-white/10 bg-[#0B1410]">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-7 sm:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.14em] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Investors &amp; Partners
              </span>
              <span className="text-[11px] text-neutral-400 tabular-nums">
                {liveStats.campuses} Campuses &middot; {liveStats.vendors} Stores &middot;{" "}
                {liveStats.products.toLocaleString()} Listings
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
              Return &amp; Equity Preview
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Currency Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-black/50 border border-white/10 text-xs">
              {(["NGN", "USD"] as Currency[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => switchCurrency(c)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                    currency === c
                      ? "bg-emerald-600 text-white"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {c === "NGN" ? "₦ NGN" : "$ USD"}
                </button>
              ))}
            </div>

            <Link
              href="/equity"
              prefetch={false}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Investor Sign In</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-6xl px-4 sm:px-6 pt-7 space-y-6">
        {/* Interactive Sliders Bar */}
        <section className="rounded-2xl bg-[#0E1612] border border-white/10 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Model Your Position</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {cfg.ticketPresets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setTicket(p.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer tabular-nums ${
                    ticket === p.value
                      ? "bg-emerald-600 text-white border-emerald-500"
                      : "bg-black/40 text-neutral-300 border-white/10 hover:border-white/30"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Ticket Size */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400 font-medium">Investment</span>
                <span className="font-extrabold text-white tabular-nums">
                  {formatMoney(ticket, currency)}
                </span>
              </div>
              <input
                type="range"
                min={cfg.minTicket}
                max={cfg.maxTicket}
                step={cfg.ticketStep}
                value={ticket}
                onChange={(e) => setTicket(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Entry Pre-Money */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400 font-medium">Pre-Money Val.</span>
                <span className="font-extrabold text-white tabular-nums">
                  {formatMoney(preMoney, currency)}
                </span>
              </div>
              <input
                type="range"
                min={cfg.minPreMoney}
                max={cfg.maxPreMoney}
                step={cfg.preMoneyStep}
                value={preMoney}
                onChange={(e) => setPreMoney(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Target Exit Multiple */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400 font-medium">Exit Target</span>
                <span className="font-extrabold text-emerald-400 tabular-nums">
                  {exitMultiple}x ({formatMoney(exitValuation, currency)})
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={25}
                step={1}
                value={exitMultiple}
                onChange={(e) => setExitMultiple(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            {/* Dilution & Liquidation Pref */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400 font-medium">
                  Future Dilution / Pref
                </span>
                <span className="font-extrabold text-white tabular-nums">
                  {dilutionPct}% &middot; {prefMultiple}x
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={45}
                  step={5}
                  value={dilutionPct}
                  onChange={(e) => setDilutionPct(Number(e.target.value))}
                  className="flex-1 accent-blue-500 cursor-pointer"
                />
                <div className="inline-flex rounded-lg bg-black/40 border border-white/10 p-0.5 text-[10px] shrink-0">
                  {[1, 1.5, 2].map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPrefMultiple(pm)}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        prefMultiple === pm
                          ? "bg-blue-600 text-white"
                          : "text-neutral-400 hover:text-white"
                      }`}
                    >
                      {pm}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Visual Executive KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0E1612] border border-white/10">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Projected Return
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-400 mt-1 tabular-nums">
              {formatMoney(projectedPayout, currency)}
            </p>
            <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
              +{formatMoney(netGain, currency)} net upside
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#0E1612] border border-white/10">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
              MOIC / 5-Yr IRR
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
              {moic.toFixed(2)}x
            </p>
            <p className="text-[11px] text-emerald-400 font-semibold mt-1 tabular-nums">
              {irr5Yr.toFixed(1)}% est. annualized IRR
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#0E1612] border border-white/10">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Entry Equity
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
              {entryStakePct.toFixed(2)}%
            </p>
            <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
              Post-money: {formatMoney(postMoney, currency)}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#0E1612] border border-white/10">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Exit Stake (Diluted)
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-blue-400 mt-1 tabular-nums">
              {exitStakePct.toFixed(2)}%
            </p>
            <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
              Pref Floor: {formatMoney(prefFloorVal, currency)}
            </p>
          </div>
        </section>

        {/* Visual Row 1: 5-Year Return Trajectory Curve + Ownership & Dilution Donut */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 5-Year Multi-Scenario Trajectory Area Chart */}
          <div className="lg:col-span-8 rounded-2xl bg-[#0E1612] border border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm sm:text-base font-bold text-white">
                  5-Year Return Trajectory
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-nums">
                <span className="text-neutral-400">
                  {activeYrData.label}:{" "}
                  <strong className="text-emerald-400">
                    {formatMoney(activeYrData.target, currency)}
                  </strong>
                </span>
                <span className="text-neutral-500">
                  Upside: {formatMoney(activeYrData.upside, currency)}
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${TW} ${TH}`}
              className="w-full h-auto block select-none"
              onMouseLeave={() => setHoveredYear(null)}
            >
              <defs>
                <linearGradient id="invTargetArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((r) => {
                const y = TPAD_T + tPlotH - r * tPlotH;
                return (
                  <g key={r}>
                    <line
                      x1={TPAD_L}
                      y1={y}
                      x2={TW - TPAD_R}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1"
                      strokeDasharray={r === 0 ? undefined : "3 4"}
                    />
                    <text
                      x={TPAD_L - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#737373"
                      fontSize="10"
                    >
                      {formatAxis(maxTrajVal * r, currency)}
                    </text>
                  </g>
                );
              })}

              {/* Upside 15x dashed reference */}
              <path
                d={buildPath("upside")}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.7"
              />

              {/* Conservative 3x dashed reference */}
              <path
                d={buildPath("conservative")}
                fill="none"
                stroke="#a3a3a3"
                strokeWidth="1.5"
                strokeDasharray="3 4"
                opacity="0.55"
              />

              {/* Target Selected Curve */}
              <path d={targetAreaD} fill="url(#invTargetArea)" />
              <path
                d={targetLineD}
                fill="none"
                stroke="#10b981"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive Year Nodes */}
              {trajectory.map((pt) => {
                const cx = xForYr(pt.year);
                const cy = yForVal(pt.target);
                const active = hoveredYear === pt.year;
                return (
                  <g key={pt.year}>
                    <rect
                      x={cx - tPlotW / 12}
                      y={TPAD_T}
                      width={tPlotW / 6}
                      height={tPlotH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredYear(pt.year)}
                      onClick={() => setHoveredYear(pt.year)}
                    />
                    {active && (
                      <line
                        x1={cx}
                        y1={TPAD_T}
                        x2={cx}
                        y2={TPAD_T + tPlotH}
                        stroke="#10b981"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={active ? 5.5 : 3.5}
                      fill="#10b981"
                      stroke="#0E1612"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={TH - 8}
                      textAnchor={
                        pt.year === 0
                          ? "start"
                          : pt.year === 5
                          ? "end"
                          : "middle"
                      }
                      fill="#a3a3a3"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-neutral-400">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
                Selected ({exitMultiple}x)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-blue-500 inline-block" />
                Upside (15x)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-neutral-400 inline-block" />
                Conservative (3x)
              </span>
            </div>
          </div>

          {/* Ownership & Dilution Ring */}
          <div className="lg:col-span-4 rounded-2xl bg-[#0E1612] border border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <h2 className="text-sm sm:text-base font-bold text-white">
              Ownership &amp; Dilution Ring
            </h2>

            <div className="flex justify-center">
              <div className="relative w-48 h-48">
                <svg viewBox="0 0 220 220" className="w-full h-full">
                  <path
                    d={describeDonutArc(110, 110, 96, 62, 0, exitAngle)}
                    fill="#10b981"
                  />
                  {dilutionAngle > 0.5 && (
                    <path
                      d={describeDonutArc(
                        110,
                        110,
                        96,
                        62,
                        exitAngle,
                        exitAngle + dilutionAngle
                      )}
                      fill="#3b82f6"
                    />
                  )}
                  <path
                    d={describeDonutArc(
                      110,
                      110,
                      96,
                      62,
                      exitAngle + dilutionAngle,
                      exitAngle + dilutionAngle + remainingAngle
                    )}
                    fill="#1f2937"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-2xl font-extrabold text-white tabular-nums">
                    {exitStakePct.toFixed(2)}%
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mt-0.5">
                    At Exit
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  Exit Stake
                </span>
                <strong className="text-white">{exitStakePct.toFixed(2)}%</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  Dilution ({dilutionPct}%)
                </span>
                <strong className="text-blue-400">
                  -{Math.max(0, entryStakePct - exitStakePct).toFixed(2)}%
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-neutral-700" />
                  Other Equity
                </span>
                <span className="text-neutral-400">
                  {(100 - entryStakePct).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Visual Row 2: Exit Multiples Payout Bars + Capital-to-Upside Waterfall */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Exit Multiple Payout Vertical Bars */}
          <div className="lg:col-span-7 rounded-2xl bg-[#0E1612] border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-white">
                Payout by Exit Multiple
              </h2>
              <span className="text-[11px] text-neutral-400">
                Tap any bar to select target
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2.5 sm:gap-4 items-end h-52 pt-4">
              {exitBars.map((bar) => {
                const hPct = Math.max(12, (bar.payout / maxBarPayout) * 100);
                const selected = exitMultiple === bar.mult;
                return (
                  <button
                    key={bar.mult}
                    type="button"
                    onClick={() => setExitMultiple(bar.mult)}
                    className="h-full flex flex-col justify-end items-center gap-2 group cursor-pointer"
                  >
                    <span
                      className={`text-[10px] sm:text-xs font-extrabold tabular-nums ${
                        selected ? "text-emerald-400" : "text-neutral-300"
                      }`}
                    >
                      {formatMoney(bar.payout, currency)}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-xl transition-all duration-300 ${
                          selected
                            ? "bg-emerald-500 shadow-[0_0_24px_rgba(16,185,129,0.25)]"
                            : "bg-white/15 group-hover:bg-white/25"
                        }`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-bold text-white">{bar.mult}x</p>
                      <p className="text-[10px] text-neutral-400 tabular-nums">
                        {bar.moic.toFixed(1)}x MOIC
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Capital-to-Upside Waterfall Breakdown */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0E1612] border border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <h2 className="text-sm sm:text-base font-bold text-white">
              Return Composition Waterfall
            </h2>

            <div className="space-y-4">
              {[
                {
                  label: "Capital Invested",
                  val: ticket,
                  pct:
                    projectedPayout > 0
                      ? Math.min(100, (ticket / projectedPayout) * 100)
                      : 100,
                  color: "bg-neutral-500",
                },
                {
                  label: `Preference Floor (${prefMultiple}x)`,
                  val: prefFloorVal,
                  pct:
                    projectedPayout > 0
                      ? Math.min(100, (prefFloorVal / projectedPayout) * 100)
                      : 100,
                  color: "bg-blue-500",
                },
                {
                  label: "Net Equity Upside",
                  val: netGain,
                  pct:
                    projectedPayout > 0
                      ? Math.min(100, (netGain / projectedPayout) * 100)
                      : 0,
                  color: "bg-emerald-500",
                },
                {
                  label: "Total Projected Payout",
                  val: projectedPayout,
                  pct: 100,
                  color: "bg-emerald-400",
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between tabular-nums">
                    <span className="text-neutral-300 font-medium">
                      {row.label}
                    </span>
                    <strong className="text-white">
                      {formatMoney(row.val, currency)}
                    </strong>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                      style={{ width: `${Math.max(4, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Minimal Footer Action Strip */}
        <footer className="rounded-2xl bg-[#0E1612] border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <p className="text-neutral-400">
            Illustrative return simulation for investors &amp; strategic partners. Not a binding offer.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="mailto:ojamarketsquare26@gmail.com?subject=Investor%20%26%20Partner%20Inquiry%20-%20Oja"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Connect With Founders</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
