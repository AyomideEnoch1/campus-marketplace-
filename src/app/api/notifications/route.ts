import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isMockDataMode } from "@/config/data-mode";
import {
  buildMockWriteBlockedPayload,
  getMockNotifications,
} from "@/lib/mock-data/provider";

export const dynamic = "force-dynamic";

// GET /api/notifications - List notifications for logged in user
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }

    if (isMockDataMode()) {
      const mockData = await getMockNotifications();
      return NextResponse.json(mockData);
    }

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: session.id },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.notification.count({
        where: { userId: session.id, isRead: false },
      }),
    ]);

    return NextResponse.json({ notifications, unreadCount });
  } catch (error: any) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ error: error.message || "Failed to load notifications" }, { status: 500 });
  }
}

// PATCH /api/notifications - Mark all as read
export async function PATCH() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (isMockDataMode()) {
      return NextResponse.json(
        buildMockWriteBlockedPayload("Mark notifications as read"),
        { status: 403 }
      );
    }

    await prisma.notification.updateMany({
      where: { userId: session.id, isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error marking all notifications as read:", error);
    return NextResponse.json({ error: error.message || "Failed to mark notifications read" }, { status: 500 });
  }
}
