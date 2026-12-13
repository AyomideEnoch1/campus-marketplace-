export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { notificationService } from "@/lib/email/notification-service";
import { createNotification } from "@/lib/notifications";
import { isMockDataMode } from "@/config/data-mode";
import { buildMockWriteBlockedPayload } from "@/lib/mock-data/provider";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin();
    if (isMockDataMode()) {
      return NextResponse.json(
        buildMockWriteBlockedPayload("Moderate product"),
        { status: 403 }
      );
    }
    const body = await request.json();
    const { status, isFeatured } = body;

    const updated = await prisma.product.update({
      where: { id: params.id },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(isFeatured !== undefined ? { isFeatured } : {}),
      },
      include: {
        vendor: { select: { userId: true, storeName: true, user: { select: { email: true } } } },
      },
    });

    if (status && updated.vendor?.userId) {
      await createNotification({
        userId: updated.vendor.userId,
        type: "SYSTEM",
        title: `Listing ${updated.status}: ${updated.title}`,
        message:
          updated.status === "PUBLISHED"
            ? `Your product "${updated.title}" is now live on the marketplace.`
            : `Your listing "${updated.title}" status changed to ${updated.status}.${body.rejectionReason ? ` Reason: ${body.rejectionReason}` : ""}`,
        link: "/dashboard/products",
      }).catch(() => {});
    }

    if (status && updated.vendor?.user?.email) {
      await notificationService.notifyVendorProductModeration({
        email: updated.vendor.user.email,
        productTitle: updated.title,
        storeName: updated.vendor.storeName,
        status: updated.status as any,
        rejectionReason: body.rejectionReason,
      }).catch(() => {});
    }

    await prisma.activityLog.create({
      data: {
        userId: admin.id,
        action: `PRODUCT_MODERATED_${status || "UPDATED"}`,
        entityType: "Product",
        entityId: updated.id,
        metadataJson: JSON.stringify({
          title: updated.title,
          vendor: updated.vendor.storeName,
          status: updated.status,
          isFeatured: updated.isFeatured,
        }),
      },
    });

    return NextResponse.json({ success: true, product: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update product" },
      { status: error.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin();
    if (isMockDataMode()) {
      return NextResponse.json(
        buildMockWriteBlockedPayload("Delete product (Admin)"),
        { status: 403 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: { vendor: { select: { storeName: true } } },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await prisma.product.delete({
      where: { id: params.id },
    });

    await prisma.activityLog.create({
      data: {
        userId: admin.id,
        action: "PRODUCT_DELETED",
        entityType: "Product",
        entityId: params.id,
        metadataJson: JSON.stringify({
          title: product.title,
          vendor: product.vendor.storeName,
        }),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete product" },
      { status: error.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
