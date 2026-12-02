export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, getSession } from "@/lib/auth";
import { getCachedCampuses } from "@/lib/db/queries";
import {
  AMBASSADOR_PAYOUT_CYCLE_MS,
  getReferralRewardConfig,
  getAmbassadorPayoutSchedule,
  getAmbassadorDashboardBanner,
} from "@/lib/referral";

export async function GET() {
  try {
    await requireAdmin();

    const [ambassadors, campuses] = await Promise.all([
      prisma.ambassadorProfile.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          userId: true,
          referralCode: true,
          status: true,
          campusId: true,
          totalClicks: true,
          pendingEarnings: true,
          paidEarnings: true,
          totalEarnings: true,
          bankAccountName: true,
          bankAccountNumber: true,
          bankName: true,
          bankVerified: true,
          createdAt: true,
          user: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          campus: {
            select: { id: true, name: true, city: true },
          },
          _count: {
            select: { referrals: true, payouts: true },
          },
          referrals: {
            select: {
              id: true,
              roleAtSignup: true,
              isQualified: true,
              rewardAmount: true,
              rewardStatus: true,
            },
          },
        },
      }),
      getCachedCampuses(),
    ]);

    const formatted = ambassadors.map((a) => {
      const vendorCount = a.referrals.filter((r) => r.roleAtSignup === "VENDOR").length;
      const qualifiedVendors = a.referrals.filter((r) => r.roleAtSignup === "VENDOR" && r.isQualified).length;
      const buyerCount = a.referrals.filter((r) => r.roleAtSignup === "BUYER").length;

      return {
        id: a.id,
        userId: a.userId,
        fullName: a.user.fullName,
        email: a.user.email,
        phone: a.user.phone,
        referralCode: a.referralCode,
        status: a.status,
        campusName: a.campus.name,
        campusId: a.campusId,
        totalClicks: a.totalClicks,
        totalReferrals: a._count.referrals,
        vendorCount,
        qualifiedVendors,
        buyerCount,
        pendingEarnings: a.pendingEarnings,
        paidEarnings: a.paidEarnings,
        totalEarnings: a.totalEarnings,
        bankAccountName: a.bankAccountName,
        bankAccountNumber: a.bankAccountNumber,
        bankName: a.bankName,
        bankVerified: a.bankVerified,
        createdAt: a.createdAt,
      };
    });

    const rewardConfig = await getReferralRewardConfig();
    const payoutSchedule = await getAmbassadorPayoutSchedule();
    const bannerConfig = await getAmbassadorDashboardBanner();

    return NextResponse.json({
      ambassadors: formatted,
      campuses,
      rewardConfig,
      payoutRequestsLocked: payoutSchedule.isLocked,
      payoutUnlockAt: payoutSchedule.unlockAt,
      payoutSchedule,
      bannerConfig,
    });
  } catch (err: any) {
    console.error("GET /api/admin/ambassadors error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch ambassadors" },
      { status: err.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}

// Record / Mark Ambassador Payout as Paid
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const session = await getSession();
    const body = await request.json();
    const { ambassadorId, amount, notes } = body;

    if (!ambassadorId || !amount || amount <= 0) {
      return NextResponse.json({ error: "Ambassador ID and valid amount required" }, { status: 400 });
    }

    const ambassador = await prisma.ambassadorProfile.findUnique({
      where: { id: ambassadorId },
      include: { user: true },
    });

    if (!ambassador) {
      return NextResponse.json({ error: "Ambassador not found" }, { status: 404 });
    }

    if (!ambassador.bankAccountNumber || !ambassador.bankName) {
      return NextResponse.json(
        { error: "Ambassador has not yet configured their bank account" },
        { status: 400 }
      );
    }

    const payoutAmount = Math.min(Number(amount), ambassador.pendingEarnings);
    const reference = `AMB-PAY-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const bankDetailsSnapshot = JSON.stringify({
      bankName: ambassador.bankName,
      accountNumber: ambassador.bankAccountNumber,
      accountName: ambassador.bankAccountName || ambassador.user.fullName,
    });

    const [updatedAmbassador, payout] = await prisma.$transaction([
      prisma.ambassadorProfile.update({
        where: { id: ambassador.id },
        data: {
          pendingEarnings: { decrement: payoutAmount },
          paidEarnings: { increment: payoutAmount },
        },
      }),
      prisma.ambassadorPayout.create({
        data: {
          ambassadorId: ambassador.id,
          amount: payoutAmount,
          reference,
          status: "SUCCESSFUL",
          bankDetails: bankDetailsSnapshot,
          notes: notes || "Direct management transfer",
          processedBy: session?.id || "admin",
          processedAt: new Date(),
        },
      }),
      // Mark pending referrals as PAID
      prisma.referral.updateMany({
        where: {
          ambassadorId: ambassador.id,
          rewardStatus: "PENDING",
        },
        data: {
          rewardStatus: "PAID",
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: `₦${payoutAmount.toLocaleString()} payout recorded for ${ambassador.user.fullName}`,
      payout,
      ambassador: updatedAmbassador,
    });
  } catch (err: any) {
    console.error("POST /api/admin/ambassadors payout error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process ambassador payout" },
      { status: 500 }
    );
  }
}

// Regulate Ambassador Referral Reward Rates, Payout Lock & Announcement Banner
export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const {
      vendorBonus,
      buyerBonus,
      qualifiedVendorBonus,
      payoutRequestsLocked,
      resetCountdown,
      banner,
    } = body;

    const updates = [];

    // Super Admin privilege check for ambassador dashboard announcement banner
    if (banner !== undefined) {
      if (admin.role !== "SUPERADMIN") {
        return NextResponse.json(
          { error: "Forbidden: Only Super Administrators have authority to manage the ambassador announcement banner." },
          { status: 403 }
        );
      }

      const bannerData = {
        enabled: Boolean(banner.enabled),
        title: typeof banner.title === "string" ? banner.title.trim() : "",
        message: typeof banner.message === "string" ? banner.message.trim() : "",
        type: ["info", "warning", "success", "announcement"].includes(banner.type)
          ? banner.type
          : "info",
        updatedAt: new Date().toISOString(),
        updatedBy: admin.fullName || admin.email,
      };

      updates.push(
        prisma.siteSetting.upsert({
          where: { key: "ambassador_dashboard_banner" },
          update: { value: JSON.stringify(bannerData) },
          create: {
            key: "ambassador_dashboard_banner",
            value: JSON.stringify(bannerData),
            description: "Announcement banner displayed on the ambassador dashboard",
          },
        })
      );
    }

    // Admin control for locking (starting 7-day countdown) or unlocking ambassador earning requests at any time
    if (payoutRequestsLocked !== undefined || resetCountdown) {
      const isLocked = resetCountdown ? true : Boolean(payoutRequestsLocked);
      updates.push(
        prisma.siteSetting.upsert({
          where: { key: "ambassador_payout_requests_locked" },
          update: { value: isLocked ? "true" : "false" },
          create: {
            key: "ambassador_payout_requests_locked",
            value: isLocked ? "true" : "false",
            description: "Controls whether the request earning action button is locked in the ambassador dashboard",
          },
        })
      );

      if (isLocked) {
        const nextUnlockIso = new Date(Date.now() + AMBASSADOR_PAYOUT_CYCLE_MS).toISOString();
        updates.push(
          prisma.siteSetting.upsert({
            where: { key: "ambassador_payout_unlock_at" },
            update: { value: nextUnlockIso },
            create: {
              key: "ambassador_payout_unlock_at",
              value: nextUnlockIso,
              description: "UTC timestamp when the 7-day ambassador payout countdown ends",
            },
          })
        );
      }
    }

    if (vendorBonus !== undefined) {
      const num = Number(vendorBonus);
      if (isNaN(num) || num < 0) {
        return NextResponse.json(
          { error: "Vendor bonus must be a valid positive number" },
          { status: 400 }
        );
      }
      updates.push(
        prisma.siteSetting.upsert({
          where: { key: "ambassador_vendor_reward" },
          update: { value: String(num) },
          create: {
            key: "ambassador_vendor_reward",
            value: String(num),
            description: "Ambassador reward amount per registered vendor in Naira",
          },
        })
      );
    }

    if (buyerBonus !== undefined) {
      const num = Number(buyerBonus);
      if (isNaN(num) || num < 0) {
        return NextResponse.json(
          { error: "Buyer bonus must be a valid positive number" },
          { status: 400 }
        );
      }
      updates.push(
        prisma.siteSetting.upsert({
          where: { key: "ambassador_buyer_reward" },
          update: { value: String(num) },
          create: {
            key: "ambassador_buyer_reward",
            value: String(num),
            description: "Ambassador reward amount per registered student buyer in Naira",
          },
        })
      );
    }

    if (qualifiedVendorBonus !== undefined) {
      const num = Number(qualifiedVendorBonus);
      if (isNaN(num) || num < 0) {
        return NextResponse.json(
          { error: "Qualified vendor bonus must be a valid positive number" },
          { status: 400 }
        );
      }
      updates.push(
        prisma.siteSetting.upsert({
          where: { key: "ambassador_qualified_vendor_reward" },
          update: { value: String(num) },
          create: {
            key: "ambassador_qualified_vendor_reward",
            value: String(num),
            description: "Ambassador reward bonus when onboarded vendor lists items in Naira",
          },
        })
      );
    }

    if (updates.length > 0) {
      await prisma.$transaction(updates);

      let action = "AMBASSADOR_REWARD_RATES_UPDATED";
      if (banner !== undefined) {
        action = "AMBASSADOR_BANNER_UPDATED";
      } else if (payoutRequestsLocked !== undefined) {
        action = "AMBASSADOR_PAYOUT_LOCK_TOGGLED";
      }

      await prisma.activityLog.create({
        data: {
          userId: admin.id,
          action,
          entityType: "AmbassadorProfile",
          metadataJson: JSON.stringify({
            vendorBonus,
            buyerBonus,
            qualifiedVendorBonus,
            payoutRequestsLocked,
            banner,
            updatedBy: admin.email,
            updatedByRole: admin.role,
          }),
        },
      });
    }

    const newConfig = await getReferralRewardConfig();
    const payoutSchedule = await getAmbassadorPayoutSchedule();
    const currentLockStatus = payoutSchedule.isLocked;
    const currentBannerConfig = await getAmbassadorDashboardBanner();

    let successMessage = "Ambassador referral settings updated successfully";
    if (banner !== undefined) {
      successMessage = banner.enabled
        ? "Ambassador announcement banner updated and activated"
        : "Ambassador announcement banner updated (currently disabled)";
    } else if (resetCountdown) {
      successMessage = "7-day ambassador payout countdown started!";
    } else if (payoutRequestsLocked !== undefined) {
      successMessage = currentLockStatus
        ? "Ambassador earning requests locked with a 7-day countdown"
        : "Ambassador earning requests are now unlocked";
    }

    return NextResponse.json({
      success: true,
      message: successMessage,
      rewardConfig: newConfig,
      payoutRequestsLocked: currentLockStatus,
      payoutUnlockAt: payoutSchedule.unlockAt,
      payoutSchedule,
      bannerConfig: currentBannerConfig,
    });
  } catch (err: any) {
    console.error("PATCH /api/admin/ambassadors error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update ambassador referral rates" },
      { status: err.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
