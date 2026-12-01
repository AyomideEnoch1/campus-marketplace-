export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { processEmailQueueBatch } from "@/lib/email/queue-processor";
import { verifyCronOrAdminAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await verifyCronOrAdminAuth(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized cron caller" }, { status: 401 });
  }

  const batchSize = Number(req.nextUrl.searchParams.get("batchSize") || "25");
  const summary = await processEmailQueueBatch(batchSize);

  return NextResponse.json({
    success: true,
    timestamp: new Date().toISOString(),
    summary,
  });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
