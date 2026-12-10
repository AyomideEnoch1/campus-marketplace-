import { prisma } from "@/lib/prisma";

export type UserAccountType = "student" | "non-student";

/**
 * Resolves whether a user's account is a Student account or a Non-Student account.
 * - For vendors: derives directly from `vendorProfile.sellerType` ("guest" => "non-student").
 * - For buyers: checks `SiteSetting` key `user_account_type:{userId}` (defaults to "student").
 */
export async function getUserAccountType(
  userId: string,
  vendorSellerType?: string | null
): Promise<UserAccountType> {
  if (vendorSellerType === "guest") return "non-student";
  if (vendorSellerType === "student") return "student";

  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { key: `user_account_type:${userId}` },
      select: { value: true },
    });
    if (setting?.value === "non-student") {
      return "non-student";
    }
  } catch (err) {
    console.error(`[getUserAccountType error for ${userId}]:`, err);
  }

  return "student";
}

export async function setUserAccountType(
  userId: string,
  accountType: UserAccountType
): Promise<void> {
  await prisma.siteSetting.upsert({
    where: { key: `user_account_type:${userId}` },
    update: { value: accountType },
    create: {
      key: `user_account_type:${userId}`,
      value: accountType,
      description: `User account type for ${userId}`,
    },
  });
}
