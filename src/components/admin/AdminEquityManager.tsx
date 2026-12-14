"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  History,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminEquityCharts } from "@/components/equity/AdminEquityCharts";
import { formatEquityMoney, formatSharePrice } from "@/lib/equity-math";
import type {
  CompanyEquitySetup,
  EmployeeGrant,
  EquityLedgerState,
  FundingRound,
  GrantType,
  InvestorRecord,
  RecordStatus,
  ValidationIssue,
} from "@/lib/equity-types";

type AdminTab = "setup" | "rounds" | "investors" | "employees" | "audit";

interface CapSummary {
  founderShares: number;
  investorShares: number;
  grantedOptionShares: number;
  optionPoolShares: number;
  remainingOptionPool: number;
  totalFullyDilutedShares: number;
  impliedValuation: number;
}

interface AdminEquityResponse {
  ledger: EquityLedgerState;
  summary: CapSummary;
  publishedSummary: CapSummary;
  issues: ValidationIssue[];
}

export function AdminEquityManager() {
  const [data, setData] = React.useState<AdminEquityResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [tab, setTab] = React.useState<AdminTab>("setup");
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Setup draft state
  const [setupForm, setSetupForm] = React.useState<CompanyEquitySetup | null>(
    null
  );

  // Round form state
  const [roundForm, setRoundForm] = React.useState<Partial<FundingRound>>({
    name: "",
    date: new Date().toISOString().slice(0, 10),
    preMoneyValuation: 0,
    amountRaised: 0,
    pricePerShare: 10,
    newSharesIssued: 0,
    shareClassId: "cls-seed-pref",
    status: "DRAFT",
    notes: "",
  });

  // Investor form state
  const [investorForm, setInvestorForm] = React.useState<Partial<InvestorRecord>>({
    name: "",
    email: "",
    amountInvested: 0,
    date: new Date().toISOString().slice(0, 10),
    roundId: "",
    pricePerShare: 10,
    shares: 0,
    shareClassId: "cls-seed-pref",
    liquidationPrefMultiple: 1,
    participating: false,
    status: "DRAFT",
  });

  // Employee form state
  const [employeeForm, setEmployeeForm] = React.useState<Partial<EmployeeGrant>>({
    name: "",
    email: "",
    roleTitle: "",
    grantType: "ISO",
    shares: 0,
    exercisedShares: 0,
    strikePrice: 1,
    vestingStartDate: new Date().toISOString().slice(0, 10),
    vestingMonths: 48,
    cliffMonths: 12,
    vestingEndDate: "",
    status: "DRAFT",
  });

  const loadLedger = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/equity", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load equity ledger");
      setData(json);
      setSetupForm(json.ledger.setup);
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  const mutate = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/equity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setData({
        ledger: json.ledger,
        summary: json.summary,
        publishedSummary: json.publishedSummary,
        issues: json.issues,
      });
      setSetupForm(json.ledger.setup);
      setFeedback({ type: "success", text: successMsg });
      return true;
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
      return false;
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data || !setupForm) {
    return (
      <div className="space-y-6">
        <div className="h-20 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse"
            />
          ))}
        </div>
        <div className="h-96 rounded-2xl bg-neutral-900 border border-neutral-800 animate-pulse" />
      </div>
    );
  }

  const { ledger, summary, issues } = data;
  const currency = ledger.setup.currency;
  const errorCount = issues.filter((i) => i.severity === "error").length;
  const draftCount =
    ledger.rounds.filter((r) => r.status === "DRAFT").length +
    ledger.investors.filter((i) => i.status === "DRAFT").length +
    ledger.employees.filter((e) => e.status === "DRAFT").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Equity Calculator &amp; Cap Table
            </h1>
            <Badge
              variant="outline"
              className="border-emerald-800 bg-emerald-950/60 text-emerald-400 text-[10px] font-bold uppercase tracking-wider"
            >
              Admin Ledger
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Authoritative company cap table, round history, investor records, and employee vesting grants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={loadLedger}
            disabled={saving}
            className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white text-xs gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
          {draftCount > 0 && (
            <Button
              size="sm"
              onClick={() => {
                if (
                  confirm(
                    `Publish all ${draftCount} draft record(s) so stakeholders can view them on their live statements?`
                  )
                ) {
                  mutate(
                    { action: "publish_all_drafts" },
                    "All draft records published to live stakeholder statements."
                  );
                }
              }}
              disabled={saving || errorCount > 0}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Publish Drafts ({draftCount})
            </Button>
          )}
          <Link href="/equity" target="_blank" prefetch={false}>
            <Button
              size="sm"
              variant="outline"
              className="border-neutral-800 bg-neutral-900 text-neutral-300 hover:text-white text-xs gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              Viewer Portal
            </Button>
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === "success"
              ? "bg-emerald-950/50 border-emerald-800/70 text-emerald-300"
              : "bg-rose-950/50 border-rose-800/70 text-rose-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Validation Banner */}
      {issues.length > 0 && (
        <div className="rounded-2xl bg-neutral-900 border border-amber-800/60 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            Cap Table Validation ({issues.length})
          </div>
          <ul className="space-y-1.5">
            {issues.map((issue, idx) => (
              <li
                key={`${issue.code}-${idx}`}
                className={`text-xs flex items-start gap-2 ${
                  issue.severity === "error"
                    ? "text-rose-300 font-semibold"
                    : "text-neutral-300"
                }`}
              >
                <span
                  className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${
                    issue.severity === "error" ? "bg-rose-400" : "bg-amber-400"
                  }`}
                />
                <span>{issue.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Implied Valuation
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {formatEquityMoney(summary.impliedValuation, currency)}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            @ {formatSharePrice(ledger.setup.currentPricePerShare, currency)} / share
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Fully Diluted Shares
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {summary.totalFullyDilutedShares.toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            of {ledger.setup.authorizedShares.toLocaleString()} authorized
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Option Pool Remaining
          </p>
          <p
            className={`text-xl sm:text-2xl font-extrabold mt-1 tabular-nums ${
              summary.remainingOptionPool < 0 ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {summary.remainingOptionPool.toLocaleString()}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5 tabular-nums">
            {summary.grantedOptionShares.toLocaleString()} granted /{" "}
            {summary.optionPoolShares.toLocaleString()} pool
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Stakeholders
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tabular-nums">
            {ledger.investors.length + ledger.employees.length}
          </p>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            {ledger.investors.length} investors &middot; {ledger.employees.length} employees
          </p>
        </div>
      </div>

      {/* Graphical Cap Table Visuals */}
      <AdminEquityCharts ledger={ledger} summary={summary} />

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-neutral-800">
        {(
          [
            { id: "setup", label: "Company Setup", icon: Building2 },
            {
              id: "rounds",
              label: `Rounds (${ledger.rounds.length})`,
              icon: TrendingUp,
            },
            {
              id: "investors",
              label: `Investors (${ledger.investors.length})`,
              icon: Layers,
            },
            {
              id: "employees",
              label: `Employees (${ledger.employees.length})`,
              icon: Users,
            },
            {
              id: "audit",
              label: `Audit Log (${ledger.auditLog.length})`,
              icon: History,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                active
                  ? "border-emerald-500 text-white bg-neutral-900"
                  : "border-transparent text-neutral-400 hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: COMPANY SETUP */}
      {tab === "setup" && (
        <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-neutral-300">Company Name</span>
              <input
                type="text"
                value={setupForm.companyName}
                onChange={(e) =>
                  setSetupForm({ ...setupForm, companyName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-neutral-300">Reporting Currency</span>
              <select
                value={setupForm.currency}
                onChange={(e) =>
                  setSetupForm({
                    ...setupForm,
                    currency: e.target.value === "USD" ? "USD" : "NGN",
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm"
              >
                <option value="NGN">Nigerian Naira (₦)</option>
                <option value="USD">US Dollar ($)</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-neutral-300">
                Current Price Per Share ({setupForm.currency})
              </span>
              <input
                type="number"
                step="0.0001"
                min="0"
                value={setupForm.currentPricePerShare}
                onChange={(e) =>
                  setSetupForm({
                    ...setupForm,
                    currentPricePerShare: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-neutral-300">Total Authorized Shares</span>
              <input
                type="number"
                min="0"
                value={setupForm.authorizedShares}
                onChange={(e) =>
                  setSetupForm({
                    ...setupForm,
                    authorizedShares: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-neutral-300">Founders Common Shares</span>
              <input
                type="number"
                min="0"
                value={setupForm.founderCommonShares}
                onChange={(e) =>
                  setSetupForm({
                    ...setupForm,
                    founderCommonShares: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-semibold text-neutral-300">Reserved Option Pool Shares</span>
              <input
                type="number"
                min="0"
                value={setupForm.optionPoolShares}
                onChange={(e) =>
                  setSetupForm({
                    ...setupForm,
                    optionPoolShares: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm tabular-nums"
              />
            </label>
          </div>

          {/* Scenario Simulator Toggle */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-neutral-950 border border-neutral-800">
            <div>
              <p className="text-sm font-bold text-white">
                Enable Hypothetical &ldquo;What-If&rdquo; Exit Simulator for Viewers
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">
                Lets employees and investors drag a clearly labelled hypothetical exit valuation slider without affecting recorded records.
              </p>
            </div>
            <input
              type="checkbox"
              checked={setupForm.allowScenarioSimulator}
              onChange={(e) =>
                setSetupForm({
                  ...setupForm,
                  allowScenarioSimulator: e.target.checked,
                })
              }
              className="w-5 h-5 accent-emerald-600 cursor-pointer shrink-0"
            />
          </div>

          {/* Share Classes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Share Classes &amp; Liquidation Preferences
              </h3>
              <Button
                size="sm"
                variant="outline"
                type="button"
                onClick={() =>
                  setSetupForm({
                    ...setupForm,
                    shareClasses: [
                      ...setupForm.shareClasses,
                      {
                        id: `cls-${Date.now()}`,
                        name: "Series A Preferred",
                        type: "PREFERRED",
                        liquidationPrefMultiple: 1,
                        participating: false,
                        seniority: setupForm.shareClasses.length + 1,
                      },
                    ],
                  })
                }
                className="border-neutral-800 bg-neutral-950 text-neutral-300 text-xs gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Class
              </Button>
            </div>

            <div className="space-y-2">
              {setupForm.shareClasses.map((sc, idx) => (
                <div
                  key={sc.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-neutral-950 border border-neutral-800 text-xs"
                >
                  <input
                    type="text"
                    value={sc.name}
                    onChange={(e) => {
                      const next = [...setupForm.shareClasses];
                      next[idx] = { ...sc, name: e.target.value };
                      setSetupForm({ ...setupForm, shareClasses: next });
                    }}
                    className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-white"
                    placeholder="Class Name"
                  />
                  <select
                    value={sc.type}
                    onChange={(e) => {
                      const next = [...setupForm.shareClasses];
                      next[idx] = {
                        ...sc,
                        type: e.target.value === "COMMON" ? "COMMON" : "PREFERRED",
                      };
                      setSetupForm({ ...setupForm, shareClasses: next });
                    }}
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-white"
                  >
                    <option value="COMMON">Common</option>
                    <option value="PREFERRED">Preferred</option>
                  </select>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={sc.liquidationPrefMultiple}
                    onChange={(e) => {
                      const next = [...setupForm.shareClasses];
                      next[idx] = {
                        ...sc,
                        liquidationPrefMultiple: Number(e.target.value),
                      };
                      setSetupForm({ ...setupForm, shareClasses: next });
                    }}
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-white tabular-nums"
                    placeholder="1x"
                  />
                  <label className="sm:col-span-2 flex items-center gap-1.5 text-neutral-300">
                    <input
                      type="checkbox"
                      checked={sc.participating}
                      onChange={(e) => {
                        const next = [...setupForm.shareClasses];
                        next[idx] = { ...sc, participating: e.target.checked };
                        setSetupForm({ ...setupForm, shareClasses: next });
                      }}
                      className="accent-emerald-600"
                    />
                    Participating
                  </label>
                  <div className="sm:col-span-1 flex justify-end">
                    {setupForm.shareClasses.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSetupForm({
                            ...setupForm,
                            shareClasses: setupForm.shareClasses.filter(
                              (x) => x.id !== sc.id
                            ),
                          })
                        }
                        className="text-neutral-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={() =>
                mutate(
                  { action: "update_setup", setup: setupForm },
                  "Company equity setup saved and logged."
                )
              }
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-2"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save Company Setup"}
            </Button>
          </div>
        </div>
      )}

      {/* TAB 2: FUNDING ROUNDS */}
      {tab === "rounds" && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">
              {roundForm.id ? "Edit Funding Round" : "Record Funding Round Event"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Round Name (e.g. Seed)"
                value={roundForm.name || ""}
                onChange={(e) => setRoundForm({ ...roundForm, name: e.target.value })}
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="date"
                value={roundForm.date || ""}
                onChange={(e) => setRoundForm({ ...roundForm, date: e.target.value })}
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="number"
                placeholder="Amount Raised"
                value={roundForm.amountRaised || ""}
                onChange={(e) =>
                  setRoundForm({ ...roundForm, amountRaised: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="number"
                step="0.0001"
                placeholder="Price Per Share"
                value={roundForm.pricePerShare || ""}
                onChange={(e) =>
                  setRoundForm({ ...roundForm, pricePerShare: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="number"
                placeholder="New Shares Issued"
                value={roundForm.newSharesIssued || ""}
                onChange={(e) =>
                  setRoundForm({
                    ...roundForm,
                    newSharesIssued: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <select
                value={roundForm.shareClassId || ""}
                onChange={(e) =>
                  setRoundForm({ ...roundForm, shareClassId: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                {ledger.setup.shareClasses.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                  </option>
                ))}
              </select>
              <select
                value={roundForm.status || "DRAFT"}
                onChange={(e) =>
                  setRoundForm({
                    ...roundForm,
                    status: e.target.value as RecordStatus,
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="PUBLISHED">Published (Live)</option>
              </select>
              <Button
                disabled={saving}
                onClick={async () => {
                  const ok = await mutate(
                    { action: "upsert_round", round: roundForm },
                    "Funding round saved."
                  );
                  if (ok) {
                    setRoundForm({
                      name: "",
                      date: new Date().toISOString().slice(0, 10),
                      preMoneyValuation: 0,
                      amountRaised: 0,
                      pricePerShare: ledger.setup.currentPricePerShare,
                      newSharesIssued: 0,
                      shareClassId: ledger.setup.shareClasses[0]?.id || "cls-seed-pref",
                      status: "DRAFT",
                    });
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                {roundForm.id ? "Update Round" : "Add Round"}
              </Button>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
            {ledger.rounds.length === 0 ? (
              <p className="p-8 text-center text-xs text-neutral-400">
                No funding rounds recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-neutral-800">
                {ledger.rounds.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{r.name}</span>
                        <Badge
                          variant={r.status === "PUBLISHED" ? "default" : "warning"}
                          className="text-[10px]"
                        >
                          {r.status}
                        </Badge>
                      </div>
                      <p className="text-neutral-400 mt-0.5 tabular-nums">
                        {r.date} &middot; Raised {formatEquityMoney(r.amountRaised, currency)}{" "}
                        &middot; {r.newSharesIssued.toLocaleString()} shares @{" "}
                        {formatSharePrice(r.pricePerShare, currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRoundForm(r)}
                        className="border-neutral-800 text-xs"
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (confirm(`Delete round "${r.name}"?`)) {
                            mutate(
                              { action: "delete_round", id: r.id },
                              `Deleted round ${r.name}.`
                            );
                          }
                        }}
                        className="border-rose-900/60 text-rose-400 text-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: INVESTORS */}
      {tab === "investors" && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">
              {investorForm.id ? "Edit Investor Record" : "Add Investor Record"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Investor Name"
                value={investorForm.name || ""}
                onChange={(e) =>
                  setInvestorForm({ ...investorForm, name: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="email"
                placeholder="Investor Login Email"
                value={investorForm.email || ""}
                onChange={(e) =>
                  setInvestorForm({ ...investorForm, email: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="number"
                placeholder={`Amount Invested (${currency})`}
                value={investorForm.amountInvested || ""}
                onChange={(e) =>
                  setInvestorForm({
                    ...investorForm,
                    amountInvested: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="number"
                step="0.0001"
                placeholder="Price Per Share"
                value={investorForm.pricePerShare || ""}
                onChange={(e) =>
                  setInvestorForm({
                    ...investorForm,
                    pricePerShare: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="number"
                placeholder="Shares (0 = auto from amount/pps)"
                value={investorForm.shares || ""}
                onChange={(e) =>
                  setInvestorForm({ ...investorForm, shares: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <select
                value={investorForm.roundId || ""}
                onChange={(e) =>
                  setInvestorForm({ ...investorForm, roundId: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                <option value="">Select Round (Optional)</option>
                {ledger.rounds.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <select
                value={investorForm.status || "DRAFT"}
                onChange={(e) =>
                  setInvestorForm({
                    ...investorForm,
                    status: e.target.value as RecordStatus,
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="PUBLISHED">Published (Live)</option>
              </select>
              <Button
                disabled={saving}
                onClick={async () => {
                  const ok = await mutate(
                    { action: "upsert_investor", investor: investorForm },
                    "Investor record saved."
                  );
                  if (ok) {
                    setInvestorForm({
                      name: "",
                      email: "",
                      amountInvested: 0,
                      date: new Date().toISOString().slice(0, 10),
                      roundId: "",
                      pricePerShare: ledger.setup.currentPricePerShare,
                      shares: 0,
                      shareClassId: "cls-seed-pref",
                      liquidationPrefMultiple: 1,
                      participating: false,
                      status: "DRAFT",
                    });
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                {investorForm.id ? "Update Investor" : "Add Investor"}
              </Button>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
            {ledger.investors.length === 0 ? (
              <p className="p-8 text-center text-xs text-neutral-400">
                No investor records added yet.
              </p>
            ) : (
              <div className="divide-y divide-neutral-800">
                {ledger.investors.map((inv) => {
                  const stakePct =
                    summary.totalFullyDilutedShares > 0
                      ? (inv.shares / summary.totalFullyDilutedShares) * 100
                      : 0;
                  return (
                    <div
                      key={inv.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white text-sm">
                            {inv.name}
                          </span>
                          <span className="text-neutral-400">{inv.email}</span>
                          <Badge
                            variant={inv.status === "PUBLISHED" ? "default" : "warning"}
                            className="text-[10px]"
                          >
                            {inv.status}
                          </Badge>
                        </div>
                        <p className="text-neutral-400 mt-1 tabular-nums">
                          Invested {formatEquityMoney(inv.amountInvested, currency)} &middot;{" "}
                          {inv.shares.toLocaleString()} shares ({stakePct.toFixed(2)}%) &middot;{" "}
                          {inv.liquidationPrefMultiple}x{" "}
                          {inv.participating ? "Participating" : "Non-Participating"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/equity?previewType=investor&previewId=${inv.id}`}
                          target="_blank"
                          prefetch={false}
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-emerald-800/60 text-emerald-400 text-xs gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview as {inv.name.split(" ")[0]}
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInvestorForm(inv)}
                          className="border-neutral-800 text-xs"
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (confirm(`Delete investor "${inv.name}"?`)) {
                              mutate(
                                { action: "delete_investor", id: inv.id },
                                `Deleted investor ${inv.name}.`
                              );
                            }
                          }}
                          className="border-rose-900/60 text-rose-400 text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: EMPLOYEES */}
      {tab === "employees" && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">
              {employeeForm.id ? "Edit Employee Grant" : "Add Employee Equity Grant"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Employee Full Name"
                value={employeeForm.name || ""}
                onChange={(e) =>
                  setEmployeeForm({ ...employeeForm, name: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="email"
                placeholder="Employee Login Email"
                value={employeeForm.email || ""}
                onChange={(e) =>
                  setEmployeeForm({ ...employeeForm, email: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="text"
                placeholder="Role / Title"
                value={employeeForm.roleTitle || ""}
                onChange={(e) =>
                  setEmployeeForm({ ...employeeForm, roleTitle: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <select
                value={employeeForm.grantType || "ISO"}
                onChange={(e) =>
                  setEmployeeForm({
                    ...employeeForm,
                    grantType: e.target.value as GrantType,
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                <option value="ISO">ISO (Incentive Option)</option>
                <option value="NSO">NSO (Non-Qualified Option)</option>
                <option value="RSU">RSU (Restricted Stock)</option>
                <option value="COMMON">Common Stock</option>
              </select>
              <input
                type="number"
                placeholder="Total Shares Granted"
                value={employeeForm.shares || ""}
                onChange={(e) =>
                  setEmployeeForm({ ...employeeForm, shares: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="number"
                step="0.0001"
                placeholder={`Strike Price (${currency})`}
                value={employeeForm.strikePrice ?? ""}
                onChange={(e) =>
                  setEmployeeForm({
                    ...employeeForm,
                    strikePrice: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="number"
                placeholder="Exercised Shares"
                value={employeeForm.exercisedShares ?? 0}
                onChange={(e) =>
                  setEmployeeForm({
                    ...employeeForm,
                    exercisedShares: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="date"
                title="Vesting Start Date"
                value={employeeForm.vestingStartDate || ""}
                onChange={(e) =>
                  setEmployeeForm({
                    ...employeeForm,
                    vestingStartDate: e.target.value,
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              />
              <input
                type="number"
                placeholder="Schedule (Months, e.g. 48)"
                value={employeeForm.vestingMonths ?? 48}
                onChange={(e) =>
                  setEmployeeForm({
                    ...employeeForm,
                    vestingMonths: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <input
                type="number"
                placeholder="Cliff (Months, e.g. 12)"
                value={employeeForm.cliffMonths ?? 12}
                onChange={(e) =>
                  setEmployeeForm({
                    ...employeeForm,
                    cliffMonths: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white tabular-nums"
              />
              <select
                value={employeeForm.status || "DRAFT"}
                onChange={(e) =>
                  setEmployeeForm({
                    ...employeeForm,
                    status: e.target.value as RecordStatus,
                  })
                }
                className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
              >
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="PUBLISHED">Published (Live)</option>
              </select>
              <Button
                disabled={saving}
                onClick={async () => {
                  const ok = await mutate(
                    { action: "upsert_employee", employee: employeeForm },
                    "Employee grant saved."
                  );
                  if (ok) {
                    setEmployeeForm({
                      name: "",
                      email: "",
                      roleTitle: "",
                      grantType: "ISO",
                      shares: 0,
                      exercisedShares: 0,
                      strikePrice: 1,
                      vestingStartDate: new Date().toISOString().slice(0, 10),
                      vestingMonths: 48,
                      cliffMonths: 12,
                      vestingEndDate: "",
                      status: "DRAFT",
                    });
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
              >
                {employeeForm.id ? "Update Grant" : "Add Employee Grant"}
              </Button>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
            {ledger.employees.length === 0 ? (
              <p className="p-8 text-center text-xs text-neutral-400">
                No employee equity grants added yet.
              </p>
            ) : (
              <div className="divide-y divide-neutral-800">
                {ledger.employees.map((emp) => {
                  const stakePct =
                    summary.totalFullyDilutedShares > 0
                      ? (emp.shares / summary.totalFullyDilutedShares) * 100
                      : 0;
                  return (
                    <div
                      key={emp.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white text-sm">
                            {emp.name}
                          </span>
                          <span className="text-neutral-400">
                            {emp.roleTitle} &middot; {emp.email}
                          </span>
                          <Badge
                            variant={emp.status === "PUBLISHED" ? "default" : "warning"}
                            className="text-[10px]"
                          >
                            {emp.status}
                          </Badge>
                        </div>
                        <p className="text-neutral-400 mt-1 tabular-nums">
                          {emp.grantType} &middot; {emp.shares.toLocaleString()} shares (
                          {stakePct.toFixed(3)}%) &middot; Strike{" "}
                          {formatSharePrice(emp.strikePrice, currency)} &middot;{" "}
                          {emp.vestingMonths}m / {emp.cliffMonths}m cliff from{" "}
                          {emp.vestingStartDate}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/equity?previewType=employee&previewId=${emp.id}`}
                          target="_blank"
                          prefetch={false}
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-emerald-800/60 text-emerald-400 text-xs gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview as {emp.name.split(" ")[0]}
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEmployeeForm(emp)}
                          className="border-neutral-800 text-xs"
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (confirm(`Delete grant for "${emp.name}"?`)) {
                              mutate(
                                { action: "delete_employee", id: emp.id },
                                `Deleted grant for ${emp.name}.`
                              );
                            }
                          }}
                          className="border-rose-900/60 text-rose-400 text-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT LOG */}
      {tab === "audit" && (
        <div className="rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
          {ledger.auditLog.length === 0 ? (
            <p className="p-8 text-center text-xs text-neutral-400">
              No audit entries yet. Every admin change is automatically logged here.
            </p>
          ) : (
            <div className="divide-y divide-neutral-800">
              {ledger.auditLog.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{entry.action}</span>
                      <span className="text-emerald-400 font-semibold">
                        {entry.entityName}
                      </span>
                    </div>
                    <p className="text-neutral-300">{entry.summary}</p>
                    <p className="text-[11px] text-neutral-500">
                      By {entry.actorName} ({entry.actorEmail})
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 tabular-nums shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(entry.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
