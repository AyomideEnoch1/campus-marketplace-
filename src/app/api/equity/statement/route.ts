export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getEquityLedger } from "@/lib/equity-db";
import {
  buildEmployeeStatement,
  buildInvestorStatement,
} from "@/lib/equity-math";
import type { EquityStatementPayload } from "@/lib/equity-types";

/**
 * Strictly isolated personal equity statement endpoint.
 * - Normal signed-in users ONLY receive their own PUBLISHED grants/investments matching session.email.
 * - Admins may pass ?previewType=employee|investor&previewId=<id> to preview any stakeholder's statement.
 */
export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.id || !session?.email) {
      return NextResponse.json(
        { error: "Please sign in to view your personal equity statement." },
        { status: 401 }
      );
    }

    const ledger = await getEquityLedger();
    const { searchParams } = new URL(request.url);
    const previewType = searchParams.get("previewType");
    const previewId = searchParams.get("previewId");
    const isAdmin = session.role === "ADMIN" || session.role === "SUPERADMIN";

    // Admin Preview-as-User Mode
    if (previewType && previewId) {
      if (!isAdmin) {
        return NextResponse.json(
          { error: "Forbidden: Admin privileges required for preview mode." },
          { status: 403 }
        );
      }

      if (previewType === "employee") {
        const grant = ledger.employees.find((e) => e.id === previewId);
        if (!grant) {
          return NextResponse.json({ error: "Employee grant not found." }, { status: 404 });
        }
        return NextResponse.json(
          {
            statements: [buildEmployeeStatement(ledger, grant, true)],
            isPreview: true,
          },
          { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      }

      if (previewType === "investor") {
        const investor = ledger.investors.find((i) => i.id === previewId);
        if (!investor) {
          return NextResponse.json({ error: "Investor record not found." }, { status: 404 });
        }
        return NextResponse.json(
          {
            statements: [buildInvestorStatement(ledger, investor, true)],
            isPreview: true,
          },
          { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      }
    }

    // Standard Read-Only Stakeholder Mode (Strict email isolation + PUBLISHED only)
    const userEmail = session.email.trim().toLowerCase();
    const statements: EquityStatementPayload[] = [];

    for (const grant of ledger.employees) {
      if (grant.status === "PUBLISHED" && grant.email.trim().toLowerCase() === userEmail) {
        statements.push(buildEmployeeStatement(ledger, grant, false));
      }
    }

    for (const inv of ledger.investors) {
      if (inv.status === "PUBLISHED" && inv.email.trim().toLowerCase() === userEmail) {
        statements.push(buildInvestorStatement(ledger, inv, false));
      }
    }

    return NextResponse.json(
      {
        statements,
        isPreview: false,
        viewerEmail: userEmail,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load equity statement" },
      { status: 500 }
    );
  }
}
