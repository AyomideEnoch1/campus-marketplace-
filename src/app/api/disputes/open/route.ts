import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createNotification, notifyAllSuperAdmins } from "@/lib/notifications";
import { notificationService } from "@/lib/email/notification-service";
import {
  evaluateDisputeWindow,
  isValidDisputeReason,
} from "@/lib/dispute-window";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const rawOrderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const { evidencePaths } = body;

    if (!rawOrderId || !reason || !description) {
      return NextResponse.json(
        { error: "orderId, reason, and detailed description are required" },
        { status: 400 }
      );
    }

    if (!isValidDisputeReason(reason)) {
      return NextResponse.json(
        { error: "Invalid dispute reason selected." },
        { status: 400 }
      );
    }

    if (description.length < 5) {
      return NextResponse.json(
        { error: "Please provide a brief explanation (at least 5 characters) describing the issue." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { id: rawOrderId },
          { orderNumber: rawOrderId },
          { tx_ref: rawOrderId },
        ],
      },
      include: {
        dispute: true,
        vendor: {
          select: {
            id: true,
            userId: true,
            storeName: true,
            user: { select: { email: true, fullName: true } },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Verify buyer ownership
    const isBuyer = order.buyerId === session.id || order.buyerEmail === session.email;
    const isAdmin = (session as any).role === "ADMIN" || (session as any).role === "SUPERADMIN";

    if (!isBuyer && !isAdmin) {
      return NextResponse.json({ error: "Only the buyer can open a dispute" }, { status: 403 });
    }

    if (order.dispute) {
      return NextResponse.json(
        { error: "A dispute is already active or recorded for this order", disputeId: order.dispute.id },
        { status: 400 }
      );
    }

    // Evaluate canonical dispute window rules (24h post-handover; VENDOR_NO_SHOW only while paid_held)
    const windowState = evaluateDisputeWindow(order);

    if (!windowState.canOpenDispute) {
      // Allow admins to override strictly expired window on delivered/confirmed orders if needed
      const canAdminOverride =
        isAdmin &&
        windowState.isExpired &&
        order.escrow_mode === "escrow" &&
        (order.escrow_status === "delivered" || order.escrow_status === "confirmed");

      if (!canAdminOverride) {
        return NextResponse.json(
          { error: windowState.blockedReason || "Dispute window is not open for this order." },
          { status: 400 }
        );
      }
    } else if (!windowState.allowedReasons.includes(reason)) {
      return NextResponse.json(
        {
          error:
            order.escrow_status === "paid_held"
              ? "Cannot dispute item condition before physical handover. Only 'Vendor No-Show' disputes can be opened before delivery."
              : `Reason '${reason}' is not permitted for this order stage.`,
        },
        { status: 400 }
      );
    }

    // Atomic: Create Dispute & Freeze Order Funds (guarded against concurrent release/duplicate dispute)
    let newDispute: any;
    try {
      newDispute = await prisma.$transaction(async (tx) => {
        const freshOrder = await tx.order.findUnique({
          where: { id: order.id },
          select: { id: true, escrow_status: true, dispute: { select: { id: true } } },
        });

        if (!freshOrder || freshOrder.dispute || freshOrder.escrow_status === "disputed") {
          throw new Error("DISPUTE_ALREADY_EXISTS");
        }

        if (!["paid_held", "delivered", "confirmed"].includes(freshOrder.escrow_status)) {
          throw new Error(`INVALID_STATE:${freshOrder.escrow_status}`);
        }

        const created = await tx.dispute.create({
          data: {
            orderId: order.id,
            buyerId: session.id || order.buyerId || "guest_buyer",
            reason,
            description,
            evidencePaths: evidencePaths ? JSON.stringify(evidencePaths) : null,
            status: "open",
          },
        });

        await tx.order.update({
          where: { id: order.id },
          data: {
            escrow_status: "disputed",
          },
        });

        return created;
      });
    } catch (txErr: any) {
      if (txErr?.code === "P2002" || txErr?.message === "DISPUTE_ALREADY_EXISTS") {
        return NextResponse.json(
          { error: "A dispute is already active or recorded for this order" },
          { status: 400 }
        );
      }
      if (typeof txErr?.message === "string" && txErr.message.startsWith("INVALID_STATE:")) {
        const st = txErr.message.split(":")[1];
        return NextResponse.json(
          { error: `Cannot open dispute: escrow funds are already in '${st}' state.` },
          { status: 400 }
        );
      }
      throw txErr;
    }

    // Send in-app notification to seller & superadmins
    const notificationTasks: Promise<any>[] = [];

    if (order.vendor?.userId) {
      notificationTasks.push(
        createNotification({
          userId: order.vendor.userId,
          type: "ORDER_STATUS",
          title: "Dispute Opened — Payout Frozen",
          message: `Buyer opened a dispute for Order #${order.orderNumber} (${reason}). Payout is frozen pending review.`,
          link: "/dashboard/orders",
        }).catch(() => {})
      );
    }

    notificationTasks.push(
      notifyAllSuperAdmins({
        title: `New Dispute Opened (#${order.orderNumber})`,
        message: `${order.buyerName || "Buyer"} opened a dispute against ${order.vendor?.storeName || "Vendor"} (${reason}).`,
        link: "/admin/escrow",
      }).catch(() => {})
    );

    // Dispatch emails to Super Admin, Vendor, and Buyer (awaited for Vercel serverless)
    notificationTasks.push(
      notificationService.notifyAdminNewDispute({
        orderNumber: order.orderNumber,
        disputeId: newDispute.id,
        reason,
        buyerName: order.buyerName || "Student",
        storeName: order.vendor?.storeName || "Vendor",
        orderTotal: order.totalAmount || 0,
      }).catch(() => {})
    );

    if (order.vendor?.user?.email) {
      notificationTasks.push(
        notificationService.notifyVendorDisputeOpened({
          email: order.vendor.user.email,
          orderNumber: order.orderNumber,
          storeName: order.vendor.storeName,
          reason,
          buyerName: order.buyerName || "Student",
          amount: order.totalAmount || 0,
        }).catch(() => {})
      );
    }

    if (order.buyerEmail) {
      notificationTasks.push(
        notificationService.notifyBuyerDisputeUpdate({
          email: order.buyerEmail,
          orderNumber: order.orderNumber,
          buyerName: order.buyerName || "Student",
          status: "OPENED",
          reason,
          notes: "Your dispute has been logged. Escrow funds are held while administrators review the details.",
        }).catch(() => {})
      );
    }

    await Promise.allSettled(notificationTasks);

    // Audit Log
    await prisma.activityLog.create({
      data: {
        userId: session.id,
        action: "DISPUTE_OPENED",
        entityType: "ORDER",
        entityId: order.id,
        metadataJson: JSON.stringify({
          disputeId: newDispute.id,
          reason,
          orderNumber: order.orderNumber,
        }),
      },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Dispute opened successfully. Funds have been frozen in escrow pending admin review.",
      disputeId: newDispute.id,
      orderStatus: "disputed",
    });
  } catch (error: any) {
    console.error("[Open Dispute Error]:", error);
    return NextResponse.json({ error: error.message || "Failed to open dispute" }, { status: 500 });
  }
}
