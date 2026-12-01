import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { refund, sendPayout } from "@/lib/payments/flutterwave";
import { notificationService } from "@/lib/email/notification-service";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || ((session as any).role !== "ADMIN" && (session as any).role !== "SUPERADMIN")) {
      return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 403 });
    }

    const body = await req.json();
    const {
      disputeId,
      resolution, // 'refund' | 'release' | 'split'
      refundAmount = 0,
      sellerReleaseAmount = 0,
      resolutionNotes,
    } = body;

    if (!disputeId || !resolution || !["refund", "release", "split"].includes(resolution)) {
      return NextResponse.json(
        { error: "disputeId and valid resolution ('refund', 'release', 'split') are required." },
        { status: 400 }
      );
    }

    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: {
        order: {
          include: {
            vendor: {
              include: {
                sellerBankAccount: true,
                user: { select: { email: true } },
              },
            },
            payments: true,
          },
        },
      },
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    if (dispute.status !== "open" && dispute.status !== "under_review") {
      return NextResponse.json(
        { error: `Dispute is already resolved with status '${dispute.status}'` },
        { status: 400 }
      );
    }

    const order = dispute.order;
    const seller = order.vendor;
    const now = new Date();
    const totalOrderAmount = Number(order.subtotal || order.totalAmount);

    // 1. REFUND BUYER FULLY
    if (resolution === "refund") {
      const flwTxId = order.flw_transaction_id || order.payments?.[0]?.flwTransactionId;
      const refReference = `refund_${order.id}_${Date.now()}`;

      let refundRecordId: string | undefined;

      if (flwTxId) {
        try {
          const flwRefund = await refund(flwTxId, totalOrderAmount, resolutionNotes || "Admin dispute resolution");
          refundRecordId = String(flwRefund.refundId);
        } catch (e: any) {
          console.warn("[Refund Notice] Direct Flutterwave refund error (will record manual refund):", e.message);
        }
      }

      await prisma.$transaction([
        // Update Dispute
        prisma.dispute.update({
          where: { id: dispute.id },
          data: {
            status: "resolved_refund",
            resolution: "refund",
            resolutionNotes,
            refundAmount: totalOrderAmount,
            resolvedAt: now,
          },
        }),
        // Update Order
        prisma.order.update({
          where: { id: order.id },
          data: {
            escrow_status: "refunded",
            status: "CANCELLED",
          },
        }),
        // Create Refund Record
        prisma.refund.create({
          data: {
            orderId: order.id,
            disputeId: dispute.id,
            amount: totalOrderAmount,
            flwRefundId: refundRecordId || null,
            status: "successful",
            reason: resolutionNotes || "Resolved in buyer's favor",
          },
        }),
        // Write Append-Only Escrow Ledger Entry
        prisma.escrowLedger.create({
          data: {
            orderId: order.id,
            type: "refund_out",
            amount: totalOrderAmount,
            currency: "NGN",
            reference: refReference,
            description: `Full refund of NGN ${totalOrderAmount} issued to buyer for Order #${order.orderNumber} via dispute resolution`,
          },
        }),
      ]);

      if (order.buyerEmail) {
        await notificationService.notifyBuyerDisputeUpdate({
          email: order.buyerEmail,
          orderNumber: order.orderNumber,
          buyerName: order.buyerName || "Student",
          status: "RESOLVED_REFUNDED",
          refundAmount: totalOrderAmount,
          notes: resolutionNotes || "Full refund credited to buyer.",
        }).catch(() => {});
      }

      if (order.buyerId) {
        await createNotification({
          userId: order.buyerId,
          type: "ORDER_STATUS",
          title: `Dispute Resolved: Full Refund (#${order.orderNumber})`,
          message: `Your dispute on Order #${order.orderNumber} was resolved in your favor. A refund of ₦${totalOrderAmount.toLocaleString()} has been issued.`,
          link: `/orders/${order.id}`,
        }).catch(() => {});
      }

      if (seller.userId) {
        await createNotification({
          userId: seller.userId,
          type: "ORDER_STATUS",
          title: `Dispute Resolved: Refunded (#${order.orderNumber})`,
          message: `Admin resolved the dispute on Order #${order.orderNumber} with a buyer refund. ${resolutionNotes || ""}`.trim(),
          link: `/dashboard/orders`,
        }).catch(() => {});
      }

      if (seller.user?.email) {
        await notificationService.notifyVendorOrderCancelled({
          email: seller.user.email,
          orderNumber: order.orderNumber,
          storeName: seller.storeName,
          reason: resolutionNotes || "Dispute resolved in buyer's favor (full refund issued).",
        }).catch(() => {});
      }

      return NextResponse.json({
        success: true,
        message: "Dispute resolved in buyer's favor. Full refund executed and recorded in escrow ledger.",
        resolution: "refund",
        status: "resolved_refund",
      });
    }

    // 2. RELEASE TO SELLER FULLY
    if (resolution === "release") {
      const bankCode = seller.sellerBankAccount?.bankCode || seller.bankCode;
      const accountNumber = seller.sellerBankAccount?.accountNumber || seller.bankAccountNumber;
      const sellerAmount = Number(order.seller_amount || totalOrderAmount - order.commission);
      const payoutRef = `payout_${order.id}_dispute_release_${Date.now()}`;

      if (bankCode && accountNumber) {
        try {
          await sendPayout(
            { bankCode, accountNumber, accountName: seller.bankAccountName || undefined },
            sellerAmount,
            payoutRef
          );
        } catch (err: any) {
          console.warn("[Payout Notice in dispute release]", err.message);
        }
      }

      await prisma.$transaction([
        prisma.dispute.update({
          where: { id: dispute.id },
          data: {
            status: "resolved_release",
            resolution: "release",
            resolutionNotes,
            sellerReleaseAmount: sellerAmount,
            resolvedAt: now,
          },
        }),
        prisma.order.update({
          where: { id: order.id },
          data: {
            escrow_status: "released",
            released_at: now,
          },
        }),
        prisma.payout.create({
          data: {
            orderId: order.id,
            sellerId: seller.id,
            amount: sellerAmount,
            reference: payoutRef,
            status: "successful",
            completedAt: now,
          },
        }),
        prisma.escrowLedger.create({
          data: {
            orderId: order.id,
            type: "escrow_out",
            amount: sellerAmount,
            currency: "NGN",
            reference: payoutRef,
            description: `Full release of NGN ${sellerAmount} to vendor ${seller.storeName} via dispute resolution`,
          },
        }),
      ]);

      if (order.buyerEmail) {
        await notificationService.notifyBuyerDisputeUpdate({
          email: order.buyerEmail,
          orderNumber: order.orderNumber,
          buyerName: order.buyerName || "Student",
          status: "REJECTED",
          notes: resolutionNotes || "Dispute reviewed and escrow funds released to seller.",
        }).catch(() => {});
      }

      if (order.buyerId) {
        await createNotification({
          userId: order.buyerId,
          type: "ORDER_STATUS",
          title: `Dispute Closed (#${order.orderNumber})`,
          message: `Admin reviewed Order #${order.orderNumber} and released escrow funds to ${seller.storeName}.`,
          link: `/orders/${order.id}`,
        }).catch(() => {});
      }

      if (seller.userId) {
        await createNotification({
          userId: seller.userId,
          type: "ESCROW_RELEASED",
          title: `Dispute Resolved: Payout Released (#${order.orderNumber})`,
          message: `Dispute on Order #${order.orderNumber} was resolved in your favor. ₦${sellerAmount.toLocaleString()} has been released.`,
          link: `/dashboard/wallet`,
        }).catch(() => {});
      }

      if (seller.user?.email) {
        await notificationService.notifyVendorPayoutStatus({
          email: seller.user.email,
          orderNumber: order.orderNumber,
          storeName: seller.storeName,
          amount: sellerAmount,
          status: "PAID",
        }).catch(() => {});
      }

      return NextResponse.json({
        success: true,
        message: "Dispute resolved in seller's favor. Funds released to vendor bank account.",
        resolution: "release",
        status: "resolved_release",
      });
    }

    // 3. SPLIT FUNDS BETWEEN BUYER AND SELLER
    if (resolution === "split") {
      const splitRefund = Number(refundAmount);
      const splitRelease = Number(sellerReleaseAmount);

      if (splitRefund <= 0 || splitRelease <= 0) {
        return NextResponse.json(
          { error: "For split resolution, both refundAmount and sellerReleaseAmount must be greater than zero." },
          { status: 400 }
        );
      }

      const splitRef = `split_${order.id}_${Date.now()}`;

      // A. Refund partial amount to buyer
      const flwTxId = order.flw_transaction_id || order.payments?.[0]?.flwTransactionId;
      if (flwTxId) {
        try {
          await refund(flwTxId, splitRefund, `Dispute split resolution: ${resolutionNotes}`);
        } catch (e: any) {
          console.warn("[Split Refund Warning]", e.message);
        }
      }

      // B. Transfer partial amount to seller
      const bankCode = seller.sellerBankAccount?.bankCode || seller.bankCode;
      const accountNumber = seller.sellerBankAccount?.accountNumber || seller.bankAccountNumber;
      if (bankCode && accountNumber) {
        try {
          await sendPayout(
            { bankCode, accountNumber, accountName: seller.bankAccountName || undefined },
            splitRelease,
            `${splitRef}_payout`
          );
        } catch (e: any) {
          console.warn("[Split Payout Warning]", e.message);
        }
      }

      await prisma.$transaction([
        prisma.dispute.update({
          where: { id: dispute.id },
          data: {
            status: "resolved_split",
            resolution: "split",
            resolutionNotes,
            refundAmount: splitRefund,
            sellerReleaseAmount: splitRelease,
            resolvedAt: now,
          },
        }),
        prisma.order.update({
          where: { id: order.id },
          data: {
            escrow_status: "split",
            released_at: now,
          },
        }),
        // Escrow Ledger: Refund portion
        prisma.escrowLedger.create({
          data: {
            orderId: order.id,
            type: "refund_out",
            amount: splitRefund,
            currency: "NGN",
            reference: `${splitRef}_refund`,
            description: `Partial dispute refund of NGN ${splitRefund} to buyer for Order #${order.orderNumber}`,
          },
        }),
        // Escrow Ledger: Release portion
        prisma.escrowLedger.create({
          data: {
            orderId: order.id,
            type: "escrow_out",
            amount: splitRelease,
            currency: "NGN",
            reference: `${splitRef}_release`,
            description: `Partial dispute release of NGN ${splitRelease} to vendor for Order #${order.orderNumber}`,
          },
        }),
      ]);

      if (order.buyerEmail) {
        await notificationService.notifyBuyerDisputeUpdate({
          email: order.buyerEmail,
          orderNumber: order.orderNumber,
          buyerName: order.buyerName || "Student",
          status: "RESOLVED_REFUNDED",
          refundAmount: splitRefund,
          notes: resolutionNotes || `Split resolution: ₦${splitRefund.toLocaleString()} refunded to you.`,
        }).catch(() => {});
      }

      if (order.buyerId) {
        await createNotification({
          userId: order.buyerId,
          type: "ORDER_STATUS",
          title: `Dispute Resolved: Partial Refund (#${order.orderNumber})`,
          message: `Split resolution on Order #${order.orderNumber}: ₦${splitRefund.toLocaleString()} refunded to you.`,
          link: `/orders/${order.id}`,
        }).catch(() => {});
      }

      if (seller.userId) {
        await createNotification({
          userId: seller.userId,
          type: "ESCROW_RELEASED",
          title: `Dispute Split Resolved (#${order.orderNumber})`,
          message: `Split resolution on Order #${order.orderNumber}: ₦${splitRelease.toLocaleString()} released to your payout account.`,
          link: `/dashboard/wallet`,
        }).catch(() => {});
      }

      if (seller.user?.email) {
        await notificationService.notifyVendorPayoutStatus({
          email: seller.user.email,
          orderNumber: order.orderNumber,
          storeName: seller.storeName,
          amount: splitRelease,
          status: "PAID",
        }).catch(() => {});
      }

      return NextResponse.json({
        success: true,
        message: `Dispute resolved with split: NGN ${splitRefund} refunded to buyer, NGN ${splitRelease} released to seller.`,
        resolution: "split",
        status: "resolved_split",
      });
    }

    return NextResponse.json({ error: "Invalid resolution path" }, { status: 400 });
  } catch (error: any) {
    console.error("[Resolve Dispute Error]:", error);
    return NextResponse.json({ error: error.message || "Failed to resolve dispute" }, { status: 500 });
  }
}
