export const dynamic = "force-dynamic";

import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  appendEquityAudit,
  getEquityLedger,
  saveEquityKey,
} from "@/lib/equity-db";
import {
  computeCapTableSummary,
  validateEquityLedger,
} from "@/lib/equity-math";
import type {
  CompanyEquitySetup,
  EmployeeGrant,
  FundingRound,
  InvestorRecord,
} from "@/lib/equity-types";

export async function GET() {
  try {
    await requireAdmin();
    const ledger = await getEquityLedger();
    const summary = computeCapTableSummary(ledger, false);
    const publishedSummary = computeCapTableSummary(ledger, true);
    const issues = validateEquityLedger(ledger);

    return NextResponse.json(
      {
        ledger,
        summary,
        publishedSummary,
        issues,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load equity ledger" },
      { status: error.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const action = String(body?.action || "");
    const ledger = await getEquityLedger();

    const actorName = admin.fullName || "Administrator";
    const actorEmail = admin.email || "";

    if (action === "update_setup") {
      const incoming = body.setup as Partial<CompanyEquitySetup>;
      const nextSetup: CompanyEquitySetup = {
        ...ledger.setup,
        companyName: String(incoming?.companyName || ledger.setup.companyName).trim(),
        currency: incoming?.currency === "USD" ? "USD" : "NGN",
        authorizedShares: Math.max(0, Number(incoming?.authorizedShares) || 0),
        founderCommonShares: Math.max(0, Number(incoming?.founderCommonShares) || 0),
        optionPoolShares: Math.max(0, Number(incoming?.optionPoolShares) || 0),
        currentPricePerShare: Math.max(0, Number(incoming?.currentPricePerShare) || 0),
        allowScenarioSimulator: incoming?.allowScenarioSimulator !== false,
        shareClasses:
          Array.isArray(incoming?.shareClasses) && incoming.shareClasses.length > 0
            ? incoming.shareClasses.map((sc, idx) => ({
                id: sc.id || `cls-${crypto.randomBytes(4).toString("hex")}`,
                name: String(sc.name || `Class ${idx + 1}`).trim(),
                type: sc.type === "COMMON" ? "COMMON" : "PREFERRED",
                liquidationPrefMultiple: Math.max(
                  0,
                  Number(sc.liquidationPrefMultiple) || 0
                ),
                participating: Boolean(sc.participating),
                seniority: Number(sc.seniority) || idx + 1,
              }))
            : ledger.setup.shareClasses,
        updatedAt: new Date().toISOString(),
      };

      await saveEquityKey("setup", nextSetup);
      await appendEquityAudit(ledger.auditLog, {
        actorName,
        actorEmail,
        action: "UPDATED_SETUP",
        entityType: "SETUP",
        entityName: nextSetup.companyName,
        summary: `Updated company setup (Authorized: ${nextSetup.authorizedShares.toLocaleString()}, Pool: ${nextSetup.optionPoolShares.toLocaleString()}, PPS: ${nextSetup.currency} ${nextSetup.currentPricePerShare}, Simulator: ${nextSetup.allowScenarioSimulator ? "On" : "Off"})`,
      });
    } else if (action === "upsert_round") {
      const r = body.round as Partial<FundingRound>;
      if (!r?.name || !r?.date) {
        return NextResponse.json(
          { error: "Round name and date are required" },
          { status: 400 }
        );
      }
      const isEdit = Boolean(r.id && ledger.rounds.some((x) => x.id === r.id));
      const record: FundingRound = {
        id: r.id || `rnd_${crypto.randomBytes(5).toString("hex")}`,
        name: String(r.name).trim(),
        date: String(r.date).trim(),
        preMoneyValuation: Math.max(0, Number(r.preMoneyValuation) || 0),
        amountRaised: Math.max(0, Number(r.amountRaised) || 0),
        pricePerShare: Math.max(0, Number(r.pricePerShare) || 0),
        newSharesIssued: Math.max(0, Number(r.newSharesIssued) || 0),
        shareClassId: String(r.shareClassId || ledger.setup.shareClasses[0]?.id || "cls-seed-pref"),
        status: r.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        notes: r.notes ? String(r.notes).trim() : "",
      };

      const nextRounds = isEdit
        ? ledger.rounds.map((x) => (x.id === record.id ? record : x))
        : [...ledger.rounds, record];

      await saveEquityKey("rounds", nextRounds);
      await appendEquityAudit(ledger.auditLog, {
        actorName,
        actorEmail,
        action: isEdit ? "UPDATED_ROUND" : "CREATED_ROUND",
        entityType: "ROUND",
        entityName: record.name,
        summary: `${isEdit ? "Updated" : "Added"} ${record.name} (${record.status}): raised ${record.amountRaised.toLocaleString()}, issued ${record.newSharesIssued.toLocaleString()} shares @ ${record.pricePerShare}/sh`,
      });
    } else if (action === "delete_round") {
      const id = String(body.id || "");
      const target = ledger.rounds.find((x) => x.id === id);
      if (target) {
        await saveEquityKey(
          "rounds",
          ledger.rounds.filter((x) => x.id !== id)
        );
        await appendEquityAudit(ledger.auditLog, {
          actorName,
          actorEmail,
          action: "DELETED_ROUND",
          entityType: "ROUND",
          entityName: target.name,
          summary: `Removed funding round ${target.name}`,
        });
      }
    } else if (action === "upsert_investor") {
      const inv = body.investor as Partial<InvestorRecord>;
      if (!inv?.name || !inv?.email) {
        return NextResponse.json(
          { error: "Investor name and email are required" },
          { status: 400 }
        );
      }
      const pps = Math.max(0, Number(inv.pricePerShare) || 0);
      const amount = Math.max(0, Number(inv.amountInvested) || 0);
      const computedShares =
        Number(inv.shares) > 0
          ? Math.round(Number(inv.shares))
          : pps > 0
          ? Math.round(amount / pps)
          : 0;

      const isEdit = Boolean(
        inv.id && ledger.investors.some((x) => x.id === inv.id)
      );
      const record: InvestorRecord = {
        id: inv.id || `inv_${crypto.randomBytes(5).toString("hex")}`,
        name: String(inv.name).trim(),
        email: String(inv.email).trim().toLowerCase(),
        amountInvested: amount,
        date: String(inv.date || new Date().toISOString().slice(0, 10)),
        roundId: String(inv.roundId || ""),
        pricePerShare: pps,
        shares: computedShares,
        shareClassId: String(
          inv.shareClassId ||
            ledger.setup.shareClasses.find((c) => c.type === "PREFERRED")?.id ||
            "cls-seed-pref"
        ),
        liquidationPrefMultiple: Math.max(
          0,
          Number(inv.liquidationPrefMultiple ?? 1)
        ),
        participating: Boolean(inv.participating),
        status: inv.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        notes: inv.notes ? String(inv.notes).trim() : "",
      };

      const nextInvestors = isEdit
        ? ledger.investors.map((x) => (x.id === record.id ? record : x))
        : [...ledger.investors, record];

      await saveEquityKey("investors", nextInvestors);
      await appendEquityAudit(ledger.auditLog, {
        actorName,
        actorEmail,
        action: isEdit ? "UPDATED_INVESTOR" : "CREATED_INVESTOR",
        entityType: "INVESTOR",
        entityName: record.name,
        summary: `${isEdit ? "Updated" : "Added"} investor ${record.name} (${record.status}): ${record.shares.toLocaleString()} shares, invested ${record.amountInvested.toLocaleString()}`,
      });
    } else if (action === "delete_investor") {
      const id = String(body.id || "");
      const target = ledger.investors.find((x) => x.id === id);
      if (target) {
        await saveEquityKey(
          "investors",
          ledger.investors.filter((x) => x.id !== id)
        );
        await appendEquityAudit(ledger.auditLog, {
          actorName,
          actorEmail,
          action: "DELETED_INVESTOR",
          entityType: "INVESTOR",
          entityName: target.name,
          summary: `Removed investor record for ${target.name} (${target.email})`,
        });
      }
    } else if (action === "upsert_employee") {
      const emp = body.employee as Partial<EmployeeGrant>;
      if (!emp?.name || !emp?.email) {
        return NextResponse.json(
          { error: "Employee name and email are required" },
          { status: 400 }
        );
      }
      const isEdit = Boolean(
        emp.id && ledger.employees.some((x) => x.id === emp.id)
      );
      const record: EmployeeGrant = {
        id: emp.id || `emp_${crypto.randomBytes(5).toString("hex")}`,
        name: String(emp.name).trim(),
        email: String(emp.email).trim().toLowerCase(),
        roleTitle: String(emp.roleTitle || "Team Member").trim(),
        grantType:
          emp.grantType === "COMMON" ||
          emp.grantType === "NSO" ||
          emp.grantType === "RSU"
            ? emp.grantType
            : "ISO",
        shares: Math.max(0, Math.round(Number(emp.shares) || 0)),
        exercisedShares: Math.max(0, Math.round(Number(emp.exercisedShares) || 0)),
        strikePrice: Math.max(0, Number(emp.strikePrice) || 0),
        vestingStartDate: String(
          emp.vestingStartDate || new Date().toISOString().slice(0, 10)
        ),
        vestingMonths: Math.max(1, Math.round(Number(emp.vestingMonths) || 48)),
        cliffMonths: Math.max(0, Math.round(Number(emp.cliffMonths) || 12)),
        vestingEndDate: emp.vestingEndDate ? String(emp.vestingEndDate).trim() : null,
        status: emp.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        notes: emp.notes ? String(emp.notes).trim() : "",
      };

      const nextEmployees = isEdit
        ? ledger.employees.map((x) => (x.id === record.id ? record : x))
        : [...ledger.employees, record];

      await saveEquityKey("employees", nextEmployees);
      await appendEquityAudit(ledger.auditLog, {
        actorName,
        actorEmail,
        action: isEdit ? "UPDATED_EMPLOYEE" : "CREATED_EMPLOYEE",
        entityType: "EMPLOYEE",
        entityName: record.name,
        summary: `${isEdit ? "Updated" : "Added"} ${record.grantType} grant for ${record.name} (${record.status}): ${record.shares.toLocaleString()} shares @ ${record.strikePrice}/sh (${record.vestingMonths}m / ${record.cliffMonths}m cliff)`,
      });
    } else if (action === "delete_employee") {
      const id = String(body.id || "");
      const target = ledger.employees.find((x) => x.id === id);
      if (target) {
        await saveEquityKey(
          "employees",
          ledger.employees.filter((x) => x.id !== id)
        );
        await appendEquityAudit(ledger.auditLog, {
          actorName,
          actorEmail,
          action: "DELETED_EMPLOYEE",
          entityType: "EMPLOYEE",
          entityName: target.name,
          summary: `Removed employee grant for ${target.name} (${target.email})`,
        });
      }
    } else if (action === "publish_all_drafts") {
      const nextRounds = ledger.rounds.map((r) => ({
        ...r,
        status: "PUBLISHED" as const,
      }));
      const nextInvestors = ledger.investors.map((i) => ({
        ...i,
        status: "PUBLISHED" as const,
      }));
      const nextEmployees = ledger.employees.map((e) => ({
        ...e,
        status: "PUBLISHED" as const,
      }));

      await Promise.all([
        saveEquityKey("rounds", nextRounds),
        saveEquityKey("investors", nextInvestors),
        saveEquityKey("employees", nextEmployees),
      ]);
      await appendEquityAudit(ledger.auditLog, {
        actorName,
        actorEmail,
        action: "PUBLISHED_ALL",
        entityType: "SETUP",
        entityName: ledger.setup.companyName,
        summary: "Published all draft funding rounds, investor records, and employee grants to live statements.",
      });
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    const updatedLedger = await getEquityLedger();
    return NextResponse.json({
      success: true,
      ledger: updatedLedger,
      summary: computeCapTableSummary(updatedLedger, false),
      publishedSummary: computeCapTableSummary(updatedLedger, true),
      issues: validateEquityLedger(updatedLedger),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update equity ledger" },
      { status: error.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
