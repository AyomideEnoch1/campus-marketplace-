import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireVendor } from "@/lib/auth";
import { notificationService } from "@/lib/email/notification-service";
import { createNotification } from "@/lib/notifications";
import { isMockDataMode } from "@/config/data-mode";
import { buildMockWriteBlockedPayload } from "@/lib/mock-data/provider";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireVendor();
    if (isMockDataMode()) {
      return NextResponse.json(
        buildMockWriteBlockedPayload("Update vendor order status"),
        { status: 403 }
      );
    }
    const vendor = await prisma.vendorProfile.findUnique({
      where: { userId: session.id },
    });

    if (!vendor) {
      return NextResponse.json({ error: "Vendor profile not found" }, { status: 404 });
    }

    const body = await request.json();
    const { status } = body;

    const existingOrder = await prisma.order.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        vendorId: true,
        escrow_mode: true,
        escrow_status: true,
        status: true,
        orderNumber: true,
        buyerId: true,
        buyerEmail: true,
        buyerName: true,
        deliveryAddress: true,
      },
    });

    if (!existingOrder || existingOrder.vendorId !== vendor.id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Security Gate: Escrow-protected orders CANNOT be manually marked DELIVERED by vendor.
    // They must be verified via the buyer's 6-digit handover code at /api/escrow/verify-delivery-code
    if (status === "DELIVERED" && existingOrder.escrow_mode === "escrow") {
      return NextResponse.json(
        {
          error:
            "Escrow-protected orders cannot be manually marked as delivered. The buyer's 6-digit handover code must be verified at handover.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.order.update({
      where: { id: params.id, vendorId: vendor.id },
      data: { status: status as any },
    });

    // Notify buyer on status transitions (Email + In-App)
    if (status === "SHIPPED" || status === "READY_FOR_PICKUP") {
      if (existingOrder.buyerId) {
        await createNotification({
          userId: existingOrder.buyerId,
          type: "ORDER_STATUS",
          title: `Order #${existingOrder.orderNumber} Ready for Pickup`,
          message: `${vendor.storeName} marked your order as ready for pickup at ${existingOrder.deliveryAddress || "your campus meetup point"}.`,
          link: `/orders/${existingOrder.id}`,
        }).catch(() => {});
      }

      if (existingOrder.buyerEmail) {
        await notificationService.notifyBuyerOrderShipped({
          email: existingOrder.buyerEmail,
          orderNumber: existingOrder.orderNumber,
          buyerName: existingOrder.buyerName || "Student",
          storeName: vendor.storeName,
          deliveryCode: "Check dashboard",
          meetupPoint: existingOrder.deliveryAddress || "Campus Meetup Zone",
        }).catch(() => {});
      }
    } else if (status === "CANCELLED") {
      if (existingOrder.buyerId) {
        await createNotification({
          userId: existingOrder.buyerId,
          type: "ORDER_STATUS",
          title: `Order #${existingOrder.orderNumber} Cancelled`,
          message: `${vendor.storeName} cancelled Order #${existingOrder.orderNumber}. ${body.reason || ""}`.trim(),
          link: `/orders/${existingOrder.id}`,
        }).catch(() => {});
      }

      if (existingOrder.buyerEmail) {
        await notificationService.notifyBuyerOrderCancelled({
          email: existingOrder.buyerEmail,
          orderNumber: existingOrder.orderNumber,
          buyerName: existingOrder.buyerName || "Student",
          reason: body.reason || "Order was cancelled by the vendor.",
        }).catch(() => {});
      }
    }

    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireVendor();
    const vendor = await prisma.vendorProfile.findUnique({
      where: { userId: session.id },
    });

    if (!vendor) {
      return NextResponse.json({ error: "Vendor profile not found" }, { status: 404 });
    }

    const order = await prisma.order.findUnique({
      where: { id: params.id },
    });

    if (!order || order.vendorId !== vendor.id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Only unpaid or cancelled orders can be dismissed/deleted by vendor
    if (order.paid_at || ["paid_held", "held", "released"].includes(order.escrow_status)) {
      return NextResponse.json(
        { error: "Cannot delete paid escrow orders" },
        { status: 400 }
      );
    }

    await prisma.orderItem.deleteMany({ where: { orderId: order.id } });
    await prisma.order.delete({ where: { id: order.id } });

    return NextResponse.json({ success: true, message: "Order removed successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
