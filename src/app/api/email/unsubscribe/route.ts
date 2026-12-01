export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

async function processUnsubscribe(token: string, type: string) {
  const pref = await prisma.emailPreference.findUnique({
    where: { unsubscribeToken: token },
    include: { user: { select: { email: true, fullName: true } } },
  });

  if (!pref) {
    return null;
  }

  const updateData: any = {};
  if (type === "all") {
    updateData.marketingEmails = false;
    updateData.cartReminders = false;
  } else {
    updateData.marketingEmails = false;
  }

  await prisma.emailPreference.update({
    where: { id: pref.id },
    data: updateData,
  });

  return pref;
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim() || "";
  const type = req.nextUrl.searchParams.get("type")?.trim() || "marketing";

  if (!token) {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;text-align:center;padding:60px 20px;"><h2>Invalid Unsubscribe Link</h2><p>Missing unsubscribe token. You can manage email settings inside your <a href="/account">Account Page</a>.</p></body></html>`,
      { status: 400, headers: { "Content-Type": "text/html" } }
    );
  }

  const pref = await processUnsubscribe(token, type);
  if (!pref) {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;text-align:center;padding:60px 20px;"><h2>Link Expired or Not Found</h2><p>Manage your email preferences anytime on your <a href="/account">Account Page</a>.</p></body></html>`,
      { status: 404, headers: { "Content-Type": "text/html" } }
    );
  }

  return new NextResponse(
    `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed — ọjà</title></head>
<body style="margin:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px;">
  <div style="max-width:440px;width:100%;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:36px 28px;text-align:center;box-shadow:0 8px 30px rgba(15,23,42,0.06);">
    <div style="width:48px;height:48px;border-radius:14px;background:#ecfdf5;color:#10b981;font-size:24px;line-height:48px;margin:0 auto 16px;">✓</div>
    <h1 style="margin:0 0 10px;font-size:20px;color:#0f172a;">You've been unsubscribed</h1>
    <p style="margin:0 0 24px;font-size:14px;line-height:22px;color:#475569;">
      <strong>${pref.user.email}</strong> will no longer receive new arrivals &amp; promotional updates from ọjà. You will still receive essential order, escrow, and security alerts.
    </p>
    <a href="/account" style="display:inline-block;background:#10b981;color:#fff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 24px;border-radius:10px;">
      Manage Email Preferences
    </a>
  </div>
</body>
</html>`,
    { status: 200, headers: { "Content-Type": "text/html" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = String(body?.token || req.nextUrl.searchParams.get("token") || "").trim();
    const type = String(body?.type || "marketing").trim();

    if (!token) {
      return NextResponse.json({ error: "Unsubscribe token is required" }, { status: 400 });
    }

    const pref = await processUnsubscribe(token, type);
    if (!pref) {
      return NextResponse.json({ error: "Invalid unsubscribe token" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Unsubscribed from marketing emails successfully.",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to unsubscribe" }, { status: 500 });
  }
}
