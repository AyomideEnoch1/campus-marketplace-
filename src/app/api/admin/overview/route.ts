import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAdminOverviewData } from "@/lib/analytics-db";
import { isMockDataMode } from "@/config/data-mode";
import { getMockAdminOverviewData } from "@/lib/mock-data/provider";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== "ADMIN" && session.role !== "SUPERADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = isMockDataMode()
      ? await getMockAdminOverviewData()
      : await getAdminOverviewData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (err) {
    console.error("[GET /api/admin/overview] Error:", err);
    return NextResponse.json(
      { error: "Failed to load real-time admin overview data" },
      { status: 500 }
    );
  }
}
