export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireAuth();

    const preference = await prisma.emailPreference.upsert({
      where: { userId: session.id },
      create: { userId: session.id },
      update: {},
      select: {
        marketingEmails: true,
        orderUpdates: true,
        securityAlerts: true,
        cartReminders: true,
      },
    });

    return NextResponse.json({ success: true, preference });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load email preferences" },
      { status: error.message?.includes("Unauthorized") ? 401 : 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();

    const data: Record<string, boolean> = {};
    if (typeof body.marketingEmails === "boolean") data.marketingEmails = body.marketingEmails;
    if (typeof body.orderUpdates === "boolean") data.orderUpdates = body.orderUpdates;
    if (typeof body.securityAlerts === "boolean") data.securityAlerts = body.securityAlerts;
    if (typeof body.cartReminders === "boolean") data.cartReminders = body.cartReminders;

    const preference = await prisma.emailPreference.upsert({
      where: { userId: session.id },
      create: {
        userId: session.id,
        ...data,
      },
      update: data,
      select: {
        marketingEmails: true,
        orderUpdates: true,
        securityAlerts: true,
        cartReminders: true,
      },
    });

    return NextResponse.json({ success: true, preference });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update email preferences" },
      { status: error.message?.includes("Unauthorized") ? 401 : 500 }
    );
  }
}
