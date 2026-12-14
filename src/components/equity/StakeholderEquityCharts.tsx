"use client";

import * as React from "react";
import {
  formatEquityMoney,
  simulateHypotheticalExit,
} from "@/lib/equity-math";
import type {
  EmployeeStatementView,
  EquityStatementPayload,
  InvestorStatementView,
} from "@/lib/equity-types";

function formatCompactVal(val: number, currency: "NGN" | "USD"): string {
  const sym = currency === "USD" ? "$" : "₦";
  if (val >= 1_000_000_000) return `${sym}${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `${sym}${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${sym}${Math.round(val / 1_000)}k`;
  return `${sym}${Math.round(val)}`;
}

/**
 * Employee Vesting Curve (Cliff Step + Linear Schedule + Live "Today" Marker)
 * and Exercised / Vested / Unvested Share Breakdown Bar.
 */
export function EmployeeVestingChart({
  stmt,
}: {
  stmt: EmployeeStatementView;
}) {
  const { grant, vestedShares, unvestedShares, exercisedShares } = stmt;
  const totalShares = Math.max(1, grant.shares);
  const totalMonths = Math.max(1, grant.vestingMonths || 48);
  const cliffMonths = Math.max(0, Math.min(grant.cliffMonths || 0, totalMonths));

  const W = 580;
  const H = 195;
  const PAD_L = 52;
  const PAD_R = 16;
  const PAD_T = 20;
  const PAD_B = 30;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const xForMonth = (m: number) => PAD_L + (m / totalMonths) * plotW;
  const yForShares = (s: number) => PAD_T + plotH - (s / totalShares) * plotH;

  const cliffShares =
    cliffMonths >= totalMonths
      ? totalShares
      : Math.floor((totalShares * cliffMonths) / totalMonths);

  // Build exact step + linear vesting path
  const curvePoints: Array<{ x: number; y: number }> = [
    { x: xForMonth(0), y: yForShares(0) },
  ];
  if (cliffMonths > 0) {
    curvePoints.push({ x: xForMonth(cliffMonths), y: yForShares(0) });
    curvePoints.push({ x: xForMonth(cliffMonths), y: yForShares(cliffShares) });
  }
  curvePoints.push({ x: xForMonth(totalMonths), y: yForShares(totalShares) });

  const lineD = curvePoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaD = `${lineD} L ${xForMonth(totalMonths).toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${xForMonth(0).toFixed(1)} ${(PAD_T + plotH).toFixed(1)} Z`;

  // Current "Today" position on the vesting curve
  const currentRatio = Math.min(1, Math.max(0, vestedShares / totalShares));
  const todayX = xForMonth(currentRatio * totalMonths);
  const todayY = yForShares(vestedShares);

  const exercisedPct = (exercisedShares / totalShares) * 100;
  const vestedUnexPct = (Math.max(0, vestedShares - exercisedShares) / totalShares) * 100;
  const unvestedPct = (unvestedShares / totalShares) * 100;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-neutral-950">
            Vesting Schedule Curve ({totalMonths}m &middot; {cliffMonths}m Cliff)
          </span>
          <span className="text-[11px] font-semibold text-emerald-800 tabular-nums">
            Today: {vestedShares.toLocaleString()} / {totalShares.toLocaleString()} vested
          </span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block select-none">
          <defs>
            <linearGradient id="empVestFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((r) => {
            const y = PAD_T + plotH - r * plotH;
            return (
              <g key={r}>
                <line
                  x1={PAD_L}
                  y1={y}
                  x2={W - PAD_R}
                  y2={y}
                  stroke="#e5e7eb"
                  strokeWidth="1"
                  strokeDasharray={r === 0 ? undefined : "3 4"}
                />
                <text
                  x={PAD_L - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#6b7280"
                  fontSize="10"
                  fontWeight="500"
                >
                  {Math.round(r * 100)}%
                </text>
              </g>
            );
          })}

          <path d={areaD} fill="url(#empVestFill)" />
          <path
            d={lineD}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Live "Today" Vertical Marker */}
          <line
            x1={todayX}
            y1={PAD_T}
            x2={todayX}
            y2={PAD_T + plotH}
            stroke="#0f172a"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
          <circle
            cx={todayX}
            cy={todayY}
            r="5"
            fill="#059669"
            stroke="#ffffff"
            strokeWidth="2"
          />

          {/* X-Axis Labels */}
          <text x={xForMonth(0)} y={H - 8} textAnchor="start" fill="#6b7280" fontSize="10">
            Start
          </text>
          {cliffMonths > 0 && cliffMonths < totalMonths && (
            <text
              x={xForMonth(cliffMonths)}
              y={H - 8}
              textAnchor="middle"
              fill="#047857"
              fontSize="10"
              fontWeight="600"
            >
              Cliff ({cliffMonths}m)
            </text>
          )}
          <text
            x={xForMonth(totalMonths)}
            y={H - 8}
            textAnchor="end"
            fill="#6b7280"
            fontSize="10"
          >
            Full ({totalMonths}m)
          </text>
        </svg>

        {/* Stacked Share Bucket Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="h-2.5 w-full rounded-full bg-neutral-200 overflow-hidden flex">
            {exercisedPct > 0 && (
              <div
                className="h-full bg-neutral-900"
                style={{ width: `${exercisedPct}%` }}
                title="Exercised"
              />
            )}
            {vestedUnexPct > 0 && (
              <div
                className="h-full bg-emerald-600"
                style={{ width: `${vestedUnexPct}%` }}
                title="Vested (Unexercised)"
              />
            )}
            {unvestedPct > 0 && (
              <div
                className="h-full bg-neutral-300"
                style={{ width: `${unvestedPct}%` }}
                title="Unvested"
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-neutral-600 tabular-nums">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-neutral-900" />
              Exercised ({exercisedShares.toLocaleString()})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              Vested Unexercised ({Math.max(0, vestedShares - exercisedShares).toLocaleString()})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-neutral-300" />
              Unvested ({unvestedShares.toLocaleString()})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Investor Dilution vs. Implied Value Chart across Funding Rounds.
 */
export function InvestorDilutionChart({
  stmt,
}: {
  stmt: InvestorStatementView;
}) {
  const { dilutionHistory, currency } = stmt;
  if (dilutionHistory.length === 0) return null;

  const W = 580;
  const H = 200;
  const PAD_L = 56;
  const PAD_R = 44;
  const PAD_T = 22;
  const PAD_B = 32;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const maxVal = Math.max(1, ...dilutionHistory.map((d) => d.impliedValue));
  const maxPct = Math.max(1, ...dilutionHistory.map((d) => d.stakePercent));

  const slotW = plotW / Math.max(dilutionHistory.length, 1);

  const pctLine = dilutionHistory
    .map((pt, idx) => {
      const cx = PAD_L + slotW * idx + slotW / 2;
      const cy = PAD_T + plotH - (pt.stakePercent / maxPct) * plotH;
      return `${idx === 0 ? "M" : "L"} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-neutral-950">
          Position Value Growth vs. Stake % Dilution
        </span>
        <div className="flex items-center gap-4 text-[11px] text-neutral-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
            Implied Value
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-blue-600 inline-block" />
            Ownership %
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block select-none">
        {[0, 0.5, 1].map((r) => {
          const y = PAD_T + plotH - r * plotH;
          return (
            <g key={r}>
              <line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke="#e5e7eb"
                strokeWidth="1"
                strokeDasharray={r === 0 ? undefined : "3 4"}
              />
              <text
                x={PAD_L - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="#6b7280"
                fontSize="10"
              >
                {formatCompactVal(maxVal * r, currency)}
              </text>
              <text
                x={W - PAD_R + 6}
                y={y + 3.5}
                textAnchor="start"
                fill="#2563eb"
                fontSize="10"
              >
                {(maxPct * r).toFixed(1)}%
              </text>
            </g>
          );
        })}

        {dilutionHistory.map((pt, idx) => {
          const cx = PAD_L + slotW * idx + slotW / 2;
          const barW = Math.min(44, slotW * 0.45);
          const barH = (pt.impliedValue / maxVal) * plotH;
          return (
            <g key={pt.roundId}>
              <rect
                x={cx - barW / 2}
                y={PAD_T + plotH - barH}
                width={barW}
                height={Math.max(3, barH)}
                rx="4"
                fill="#059669"
                opacity="0.85"
              />
              <text
                x={cx}
                y={H - 10}
                textAnchor="middle"
                fill="#4b5563"
                fontSize="10"
                fontWeight="600"
              >
                {pt.roundName.slice(0, 12)}
              </text>
            </g>
          );
        })}

        <path
          d={pctLine}
          fill="none"
          stroke="#2563eb"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {dilutionHistory.map((pt, idx) => {
          const cx = PAD_L + slotW * idx + slotW / 2;
          const cy = PAD_T + plotH - (pt.stakePercent / maxPct) * plotH;
          return (
            <circle
              key={`dot-${pt.roundId}`}
              cx={cx}
              cy={cy}
              r="4"
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Visual 4-Scenario Exit Payout Bar Chart inside the What-If Exit Simulator.
 */
export function ExitScenarioComparisonChart({
  statement,
  currentImpliedVal,
  selectedExitValuation,
}: {
  statement: EquityStatementPayload;
  currentImpliedVal: number;
  selectedExitValuation: number;
}) {
  const { currency, waterfallContext } = statement;
  const scenarios = [
    { label: "1x Current", val: currentImpliedVal },
    { label: "2x Exit", val: currentImpliedVal * 2 },
    { label: "5x Exit", val: currentImpliedVal * 5 },
    { label: "10x Exit", val: currentImpliedVal * 10 },
  ].map((s) => {
    const res =
      statement.kind === "employee"
        ? simulateHypotheticalExit({
            exitValuation: s.val,
            kind: "employee",
            shares: statement.grant.shares,
            strikePrice: statement.grant.strikePrice,
            exercisedShares: statement.exercisedShares,
            waterfallContext,
          })
        : simulateHypotheticalExit({
            exitValuation: s.val,
            kind: "investor",
            shares: statement.investor.shares,
            amountInvested: statement.investor.amountInvested,
            liquidationPrefMultiple: statement.investor.liquidationPrefMultiple,
            participating: statement.investor.participating,
            waterfallContext,
          });
    return {
      ...s,
      payout: statement.kind === "employee" ? res.netPayout : res.grossPayout,
    };
  });

  const maxPayout = Math.max(1, ...scenarios.map((s) => s.payout));

  return (
    <div className="pt-2 space-y-2.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
        Illustrative Payout Across Exit Multiples
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {scenarios.map((s) => {
          const heightPct = Math.max(8, (s.payout / maxPayout) * 100);
          const isClosest =
            Math.abs(selectedExitValuation - s.val) < currentImpliedVal * 0.4;
          return (
            <div
              key={s.label}
              className={`p-3 rounded-xl border bg-white flex flex-col justify-between gap-2 ${
                isClosest ? "border-emerald-600 ring-1 ring-emerald-600/30" : "border-neutral-200"
              }`}
            >
              <div className="h-16 flex items-end">
                <div
                  className={`w-full rounded-t-md transition-all duration-300 ${
                    isClosest ? "bg-emerald-600" : "bg-neutral-900/80"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  {s.label}
                </p>
                <p className="text-xs font-extrabold text-neutral-950 tabular-nums mt-0.5">
                  {formatEquityMoney(s.payout, currency)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
