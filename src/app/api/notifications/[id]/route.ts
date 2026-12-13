import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isMockDataMode } from "@/config/data-mode";
import { buildMockWriteBlockedPayload } from "@/lib/mock-data/provider";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (isMockDataMode()) {
      return NextResponse.json(
        buildMockWriteBlockedPayload("Mark notification as read"),
        { status: 403 }
      );
    }

    await prisma.notification.updateMany({
      where: {
        id: params.id,
        userId: session.id,
      },
      data: { isRead: true },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error marking notification read:", error);
    return NextResponse.json({ error: error.message || "Failed to mark notification read" }, { status: 500 });
  }
}
