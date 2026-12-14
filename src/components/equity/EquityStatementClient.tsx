"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EmployeeVestingChart,
  ExitScenarioComparisonChart,
  InvestorDilutionChart,
} from "@/components/equity/StakeholderEquityCharts";
import {
  formatEquityMoney,
  formatSharePrice,
  simulateHypotheticalExit,
} from "@/lib/equity-math";
import type {
  EmployeeStatementView,
  EquityStatementPayload,
  InvestorStatementView,
} from "@/lib/equity-types";

function WhatIfExitSimulator({
  statement,
}: {
  statement: EquityStatementPayload;
}) {
  const { currency, waterfallContext, currentPricePerShare } = statement;
  const currentImpliedVal = Math.max(
    1_000_000,
    Math.round(
      waterfallContext.totalFullyDilutedShares * (currentPricePerShare || 10)
    )
  );

  const minVal = Math.max(100_000, Math.round(currentImpliedVal * 0.25));
  const maxVal = Math.max(10_000_000, Math.round(currentImpliedVal * 10));
  const [exitValuation, setExitValuation] = React.useState<number>(
    Math.round(currentImpliedVal * 2)
  );

  const sim = React.useMemo(() => {
    if (statement.kind === "employee") {
      return simulateHypotheticalExit({
        exitValuation,
        kind: "employee",
        shares: statement.grant.shares,
        strikePrice: statement.grant.strikePrice,
        exercisedShares: statement.exercisedShares,
        waterfallContext,
      });
    }
    return simulateHypotheticalExit({
      exitValuation,
      kind: "investor",
      shares: statement.investor.shares,
      amountInvested: statement.investor.amountInvested,
      liquidationPrefMultiple: statement.investor.liquidationPrefMultiple,
      participating: statement.investor.participating,
      waterfallContext,
    });
  }, [exitValuation, statement, waterfallContext]);

  const presets = [
    { label: "1x Current", val: currentImpliedVal },
    { label: "2x Exit", val: currentImpliedVal * 2 },
    { label: "5x Exit", val: currentImpliedVal * 5 },
    { label: "10x Exit", val: currentImpliedVal * 10 },
  ];

  return (
    <section className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm sm:text-base font-bold text-neutral-950">
              Exit Scenario Explorer
            </h3>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-200">
              Hypothetical &mdash; Not Your Recorded Value
            </span>
          </div>
          <p className="text-xs text-neutral-600">
            Explore illustrative exit outcomes accounting for preferred liquidation overhang. Nothing here is saved or alters your official statement.
          </p>
        </div>
      </div>

      {/* Slider & Presets */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-semibold text-neutral-700">
            Hypothetical Company Exit Valuation
          </span>
          <span className="text-lg sm:text-xl font-extrabold text-neutral-950 tabular-nums">
            {formatEquityMoney(exitValuation, currency)}
          </span>
        </div>

        <input
          type="range"
          min={minVal}
          max={maxVal}
          step={Math.max(10_000, Math.round((maxVal - minVal) / 100))}
          value={exitValuation}
          onChange={(e) => setExitValuation(Number(e.target.value))}
          className="w-full accent-emerald-700 cursor-pointer"
        />

        <div className="flex flex-wrap items-center gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setExitValuation(p.val)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                exitValuation === p.val
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Projected Output Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <div className="p-4 rounded-xl bg-white border border-neutral-200">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Implied Share Price
          </p>
          <p className="text-lg font-extrabold text-neutral-950 mt-1 tabular-nums">
            {formatSharePrice(sim.impliedPricePerShare, currency)}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-neutral-200">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Estimated Gross Payout
          </p>
          <p className="text-lg font-extrabold text-emerald-700 mt-1 tabular-nums">
            {formatEquityMoney(sim.grossPayout, currency)}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-neutral-200">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            {statement.kind === "employee"
              ? "Est. Net Payout (After Exercise)"
              : "Projected MOIC"}
          </p>
          <p className="text-lg font-extrabold text-neutral-950 mt-1 tabular-nums">
            {statement.kind === "employee"
              ? formatEquityMoney(sim.netPayout, currency)
              : `${sim.moic.toFixed(2)}x`}
          </p>
        </div>
      </div>

      {/* Visual Exit Multiples Bar Comparison */}
      <ExitScenarioComparisonChart
        statement={statement}
        currentImpliedVal={currentImpliedVal}
        selectedExitValuation={exitValuation}
      />
    </section>
  );
}

function EmployeeStatementCard({ stmt }: { stmt: EmployeeStatementView }) {
  const { currency, grant } = stmt;

  return (
    <div className="space-y-6">
      {/* Official Recorded Statement */}
      <section className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
        <div className="px-5 sm:px-7 py-5 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-800">
                Official Recorded Equity Statement
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200">
                <Lock className="w-3 h-3" /> Read-Only
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight mt-1">
              {grant.name} &mdash; {grant.grantType} Grant
            </h2>
            <p className="text-xs text-neutral-600 mt-0.5">
              {stmt.companyName} &middot; {grant.roleTitle} &middot; As of{" "}
              {stmt.asOfDate}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Fully Diluted Ownership
            </p>
            <p className="text-xl font-extrabold text-neutral-950 tabular-nums">
              {stmt.ownershipPercent.toFixed(3)}%
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* 4 Core KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Vested Shares
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                {stmt.vestedShares.toLocaleString()}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                {stmt.percentVested.toFixed(1)}% of {grant.shares.toLocaleString()}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Unvested Shares
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-neutral-950 mt-1 tabular-nums">
                {stmt.unvestedShares.toLocaleString()}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                Fully vested {stmt.fullyVestedDate}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Current Value (Total)
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-neutral-950 mt-1 tabular-nums">
                {formatEquityMoney(stmt.currentGrossValue, currency)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                Vested: {formatEquityMoney(stmt.vestedGrossValue, currency)}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Cost to Exercise
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-neutral-950 mt-1 tabular-nums">
                {formatEquityMoney(stmt.costToExerciseVested, currency)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                Vested unexercised &middot; Strike{" "}
                {formatSharePrice(grant.strikePrice, currency)}
              </p>
            </div>
          </div>

          {/* Graphical Vesting Curve & Share Breakdown */}
          <EmployeeVestingChart stmt={stmt} />

          {/* Vesting Progress & Next Vest Callout */}
          <div className="p-4 sm:p-5 rounded-xl border border-neutral-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="font-bold text-neutral-950">
                Vesting Progress ({grant.vestingMonths} months &middot;{" "}
                {grant.cliffMonths}-month cliff)
              </span>
              {stmt.nextVestDate ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" />
                  Next vest: {stmt.nextVestDate} (+
                  {stmt.nextVestShares.toLocaleString()} shares)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Vesting schedule complete
                </span>
              )}
            </div>

            <div className="h-2.5 w-full rounded-full bg-neutral-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                style={{ width: `${Math.min(100, stmt.percentVested)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 tabular-nums">
              <span>Exercised: {stmt.exercisedShares.toLocaleString()}</span>
              <span>
                Vested &amp; Unexercised:{" "}
                {stmt.vestedUnexercisedShares.toLocaleString()}
              </span>
              <span>Cliff Date: {stmt.cliffDate}</span>
            </div>
          </div>

          {/* Vesting Timeline */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Vesting Schedule Timeline
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {stmt.timeline.map((m) => (
                <div
                  key={`${m.label}-${m.date}`}
                  className={`p-3 rounded-xl border text-xs ${
                    m.isReached
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-white border-neutral-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-neutral-950">{m.label}</span>
                    {m.isReached && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                    {m.date}
                  </p>
                  <p className="font-semibold text-neutral-900 mt-1.5 tabular-nums">
                    {m.cumulativeVested.toLocaleString()} sh (
                    {m.percentVested.toFixed(0)}%)
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {stmt.allowScenarioSimulator && <WhatIfExitSimulator statement={stmt} />}
    </div>
  );
}

function InvestorStatementCard({ stmt }: { stmt: InvestorStatementView }) {
  const { currency, investor } = stmt;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
        <div className="px-5 sm:px-7 py-5 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-800">
                Official Investor Equity Statement
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200">
                <Lock className="w-3 h-3" /> Read-Only
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight mt-1">
              {investor.name} &mdash; {stmt.shareClassName}
            </h2>
            <p className="text-xs text-neutral-600 mt-0.5">
              {stmt.companyName} &middot; {stmt.roundName} &middot;{" "}
              {investor.liquidationPrefMultiple}x{" "}
              {investor.participating ? "Participating" : "Non-Participating"} &middot; As
              of {stmt.asOfDate}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500">
              Shares Held
            </p>
            <p className="text-xl font-extrabold text-neutral-950 tabular-nums">
              {investor.shares.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Amount Invested
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-neutral-950 mt-1 tabular-nums">
                {formatEquityMoney(investor.amountInvested, currency)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                Entry @ {formatSharePrice(investor.pricePerShare, currency)}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Current Stake
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-neutral-950 mt-1 tabular-nums">
                {stmt.ownershipPercent.toFixed(2)}%
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                of {stmt.totalFullyDilutedShares.toLocaleString()} shares
              </p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Current Value
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                {formatEquityMoney(stmt.currentValue, currency)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                @ {formatSharePrice(stmt.currentPricePerShare, currency)} / share
              </p>
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                MOIC
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-neutral-950 mt-1 tabular-nums">
                {stmt.moic.toFixed(2)}x
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                {stmt.unrealizedGain >= 0 ? "+" : ""}
                {formatEquityMoney(stmt.unrealizedGain, currency)} unrealized
              </p>
            </div>
          </div>

          {/* Graphical Dilution vs Value Growth Chart */}
          <InvestorDilutionChart stmt={stmt} />

          {/* Dilution History Across Rounds */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Ownership &amp; Dilution History Across Rounds
              </h3>
            </div>
            {stmt.dilutionHistory.length === 0 ? (
              <p className="text-xs text-neutral-500 p-4 rounded-xl border border-neutral-200 bg-neutral-50">
                No published funding round events recorded after your entry date yet.
              </p>
            ) : (
              <div className="rounded-xl border border-neutral-200 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="px-4 py-2.5">Round</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5 text-right">Total Shares</th>
                      <th className="px-4 py-2.5 text-right">Stake %</th>
                      <th className="px-4 py-2.5 text-right">Implied Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 tabular-nums">
                    {stmt.dilutionHistory.map((pt) => (
                      <tr key={pt.roundId}>
                        <td className="px-4 py-3 font-bold text-neutral-950">
                          {pt.roundName}
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{pt.date}</td>
                        <td className="px-4 py-3 text-right text-neutral-700">
                          {pt.totalSharesAfter.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-neutral-950">
                          {pt.stakePercent.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                          {formatEquityMoney(pt.impliedValue, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {stmt.allowScenarioSimulator && <WhatIfExitSimulator statement={stmt} />}
    </div>
  );
}

export function EquityStatementClient({
  previewType,
  previewId,
}: {
  previewType?: string;
  previewId?: string;
}) {
  const [statements, setStatements] = React.useState<EquityStatementPayload[]>([]);
  const [isPreview, setIsPreview] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams();
    if (previewType && previewId) {
      params.set("previewType", previewType);
      params.set("previewId", previewId);
    }
    const qs = params.toString();

    fetch(`/api/equity/statement${qs ? `?${qs}` : ""}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Unable to load statement");
        setStatements(Array.isArray(json.statements) ? json.statements : []);
        setIsPreview(Boolean(json.isPreview));
      })
      .catch((err: any) => setError(err.message))
      .finally(() => setLoading(false));
  }, [previewType, previewId]);

  return (
    <div className="min-h-screen bg-[#FAFAF8] py-10 sm:py-14">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 space-y-6">
        {isPreview && (
          <div className="rounded-xl bg-[#0D1F18] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold">
                Admin Preview Mode &mdash; Viewing exact stakeholder statement (includes Draft data).
              </span>
            </div>
            <Link href="/admin/equity" prefetch={false}>
              <Button
                size="sm"
                variant="outline"
                className="border-white/20 bg-white/10 text-white hover:bg-white/20 text-xs gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin Ledger
              </Button>
            </Link>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="h-52 rounded-2xl bg-white border border-neutral-200 animate-pulse" />
            <div className="h-44 rounded-2xl bg-white border border-neutral-200 animate-pulse" />
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-white border border-neutral-200 p-8 text-center space-y-4">
            <ShieldCheck className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="text-sm font-bold text-neutral-950">{error}</p>
            <Link href="/auth/login?redirect=/equity" prefetch={false}>
              <Button className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold">
                Sign In to View Statement
              </Button>
            </Link>
          </div>
        ) : statements.length === 0 ? (
          <div className="rounded-2xl bg-white border border-neutral-200 p-10 text-center space-y-3">
            <Lock className="w-8 h-8 text-neutral-400 mx-auto" />
            <h1 className="text-lg font-bold text-neutral-950">
              No Published Equity Statement Found
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto">
              There are currently no published employee grants or investor records linked to your account email. Contact your company administrator if you expect a statement here.
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {statements.map((stmt, idx) =>
              stmt.kind === "employee" ? (
                <EmployeeStatementCard
                  key={`emp-${stmt.grant.id}-${idx}`}
                  stmt={stmt}
                />
              ) : (
                <InvestorStatementCard
                  key={`inv-${stmt.investor.id}-${idx}`}
                  stmt={stmt}
                />
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
