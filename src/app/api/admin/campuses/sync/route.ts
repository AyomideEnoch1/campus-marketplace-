export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { syncCanonicalUniversities } from "@/lib/campus-catalog";

export async function POST() {
  try {
    const admin = await requireAdmin();
    const result = await syncCanonicalUniversities(admin.id);
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to sync universities" },
      { status: error.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
