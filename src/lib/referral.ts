import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";

export const REFERRAL_COOKIE_NAME = "campus_ref";
export const REFERRAL_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days in seconds

export const REWARD_CONFIG = {
  BUYER_BONUS: 100,      // ₦100 per registered student buyer
  VENDOR_BONUS: 500,     // ₦500 per registered student vendor
  QUALIFIED_VENDOR_BONUS: 1000, // additional bonus once vendor uploads items
};

export interface ReferralRewardConfig {
  vendorBonus: number;
  buyerBonus: number;
  qualifiedVendorBonus: number;
}

/**
 * Fetch dynamic referral reward config regulated by admin in SiteSettings,
 * with graceful fallback to default REWARD_CONFIG
 */
export async function getReferralRewardConfig(): Promise<ReferralRewardConfig> {
  try {
    const settings = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: [
            "ambassador_vendor_reward",
            "ambassador_buyer_reward",
            "ambassador_qualified_vendor_reward",
          ],
        },
      },
    });

    const config: ReferralRewardConfig = {
      vendorBonus: REWARD_CONFIG.VENDOR_BONUS,
      buyerBonus: REWARD_CONFIG.BUYER_BONUS,
      qualifiedVendorBonus: REWARD_CONFIG.QUALIFIED_VENDOR_BONUS,
    };

    settings.forEach((s) => {
      const val = parseFloat(s.value);
      if (!isNaN(val) && val >= 0) {
        if (s.key === "ambassador_vendor_reward") config.vendorBonus = val;
        if (s.key === "ambassador_buyer_reward") config.buyerBonus = val;
        if (s.key === "ambassador_qualified_vendor_reward") config.qualifiedVendorBonus = val;
      }
    });

    return config;
  } catch (err) {
    console.error("Error reading referral reward config:", err);
    return {
      vendorBonus: REWARD_CONFIG.VENDOR_BONUS,
      buyerBonus: REWARD_CONFIG.BUYER_BONUS,
      qualifiedVendorBonus: REWARD_CONFIG.QUALIFIED_VENDOR_BONUS,
    };
  }
}

export const AMBASSADOR_PAYOUT_CYCLE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AmbassadorPayoutSchedule {
  isLocked: boolean;
  unlockAt: string | null;
  manuallyUnlocked: boolean;
  remainingMs: number;
}

/**
 * Fetch ambassador payout schedule & lock status regulated by Admins in SiteSetting.
 * - Default / locked mode runs a 7-day countdown (`ambassador_payout_unlock_at`).
 * - Once the 7-day countdown expires, the claim/request button automatically unlocks.
 * - Admins can manually unlock at any time (`ambassador_payout_requests_locked = "false"`)
 *   or lock & start a fresh 7-day countdown (`ambassador_payout_requests_locked = "true"`).
 */
export async function getAmbassadorPayoutSchedule(): Promise<AmbassadorPayoutSchedule> {
  try {
    const settings = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: ["ambassador_payout_requests_locked", "ambassador_payout_unlock_at"],
        },
      },
    });

    const lockSetting = settings.find((s) => s.key === "ambassador_payout_requests_locked");
    const unlockSetting = settings.find((s) => s.key === "ambassador_payout_unlock_at");

    // Explicitly unlocked by admin at any time
    if (lockSetting?.value === "false") {
      return {
        isLocked: false,
        unlockAt: null,
        manuallyUnlocked: true,
        remainingMs: 0,
      };
    }

    const now = Date.now();
    let unlockTimeMs: number | null = null;

    if (unlockSetting?.value) {
      const parsed = new Date(unlockSetting.value).getTime();
      if (!isNaN(parsed)) {
        unlockTimeMs = parsed;
      }
    }

    // Initialize 7-day countdown if uninitialized or if legacy lock has no unlock timestamp
    if (unlockTimeMs === null) {
      const baseTime = lockSetting ? lockSetting.updatedAt.getTime() : now;
      unlockTimeMs = baseTime + AMBASSADOR_PAYOUT_CYCLE_MS;
      const unlockIso = new Date(unlockTimeMs).toISOString();

      await Promise.all([
        !lockSetting
          ? prisma.siteSetting.upsert({
              where: { key: "ambassador_payout_requests_locked" },
              update: {},
              create: {
                key: "ambassador_payout_requests_locked",
                value: "true",
                description: "Controls whether ambassador payout requests are in weekly countdown lock",
              },
            })
          : Promise.resolve(),
        prisma.siteSetting.upsert({
          where: { key: "ambassador_payout_unlock_at" },
          update: { value: unlockIso },
          create: {
            key: "ambassador_payout_unlock_at",
            value: unlockIso,
            description: "UTC timestamp when the 7-day ambassador payout countdown ends",
          },
        }),
      ]).catch(() => {});
    }

    const remainingMs = Math.max(0, unlockTimeMs - now);
    const unlockIso = new Date(unlockTimeMs).toISOString();

    return {
      isLocked: remainingMs > 0,
      unlockAt: unlockIso,
      manuallyUnlocked: false,
      remainingMs,
    };
  } catch (err) {
    console.error("Error reading ambassador payout schedule:", err);
    return {
      isLocked: false,
      unlockAt: null,
      manuallyUnlocked: false,
      remainingMs: 0,
    };
  }
}

/**
 * Fetch ambassador payout request lock status regulated by Admin in SiteSetting.
 * Returns true if locked (countdown active), false if unlocked (requests allowed).
 */
export async function getAmbassadorPayoutLockStatus(): Promise<boolean> {
  const schedule = await getAmbassadorPayoutSchedule();
  return schedule.isLocked;
}

export interface AmbassadorBannerConfig {
  enabled: boolean;
  message: string;
  title?: string;
  type?: "info" | "warning" | "success" | "announcement";
  updatedAt?: string;
}

/**
 * Fetch announcement banner for the Ambassador Hub, written by Super Admin.
 */
export async function getAmbassadorDashboardBanner(): Promise<AmbassadorBannerConfig> {
  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { key: "ambassador_dashboard_banner" },
    });
    if (!setting || !setting.value) {
      return { enabled: false, message: "", type: "info" };
    }
    const parsed = JSON.parse(setting.value);
    return {
      enabled: Boolean(parsed.enabled),
      message: typeof parsed.message === "string" ? parsed.message : "",
      title: typeof parsed.title === "string" ? parsed.title : "",
      type: ["info", "warning", "success", "announcement"].includes(parsed.type)
        ? parsed.type
        : "info",
      updatedAt: parsed.updatedAt,
    };
  } catch (err) {
    console.error("Error reading ambassador dashboard banner:", err);
    return { enabled: false, message: "", type: "info" };
  }
}

/**
 * Increment ambassador click/scan count idempotently
 */
export async function recordReferralClick(code: string) {
  try {
    const cleanCode = code.trim().toUpperCase();
    await prisma.ambassadorProfile.updateMany({
      where: {
        referralCode: {
          equals: cleanCode,
          mode: "insensitive",
        },
        status: "ACTIVE",
      },
      data: {
        totalClicks: { increment: 1 },
      },
    });
  } catch (err) {
    console.error("Error recording referral click:", err);
  }
}

/**
 * Link a newly registered user to an ambassador if a referral code is provided
 * Checks both explicit code and 30-day cookie
 */
export async function attributeReferral({
  newUserId,
  role,
  explicitCode,
}: {
  newUserId: string;
  role: "BUYER" | "VENDOR";
  explicitCode?: string | null;
}) {
  try {
    let codeToUse = explicitCode?.trim().toUpperCase();

    if (!codeToUse) {
      try {
        const cookieStore = cookies();
        codeToUse = cookieStore.get(REFERRAL_COOKIE_NAME)?.value?.trim().toUpperCase();
      } catch {
        // cookies() may not be available in non-request contexts
      }
    }

    if (!codeToUse) return null;

    // Look up active ambassador
    const ambassador = await prisma.ambassadorProfile.findFirst({
      where: {
        referralCode: {
          equals: codeToUse,
          mode: "insensitive",
        },
        status: "ACTIVE",
      },
    });

    if (!ambassador) return null;

    // Prevent self-referral
    if (ambassador.userId === newUserId) return null;

    // Regulated reward amount based on role
    const config = await getReferralRewardConfig();
    const rewardAmount = role === "VENDOR" ? config.vendorBonus : config.buyerBonus;

    // Create the referral record
    const referral = await prisma.referral.create({
      data: {
        ambassadorId: ambassador.id,
        referredUserId: newUserId,
        roleAtSignup: role,
        rewardAmount: rewardAmount,
        rewardStatus: "PENDING",
        isQualified: false,
        notes: `Referred via code ${codeToUse} as ${role}`,
      },
    });

    // Update ambassador's pending earnings
    await prisma.ambassadorProfile.update({
      where: { id: ambassador.id },
      data: {
        pendingEarnings: { increment: rewardAmount },
        totalEarnings: { increment: rewardAmount },
      },
    });

    return referral;
  } catch (err) {
    console.error("Error attributing referral:", err);
    return null;
  }
}

/**
 * Marks a vendor referral as qualified once the vendor publishes a product or gets verified
 */
export async function qualifyVendorReferral(userId: string) {
  try {
    const referral = await prisma.referral.findUnique({
      where: { referredUserId: userId },
    });

    if (!referral || referral.isQualified) return;

    await prisma.referral.update({
      where: { id: referral.id },
      data: {
        isQualified: true,
        rewardStatus: "APPROVED",
      },
    });
  } catch (err) {
    console.error("Error qualifying vendor referral:", err);
  }
}
