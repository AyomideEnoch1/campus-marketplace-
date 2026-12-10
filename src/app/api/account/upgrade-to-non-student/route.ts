export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  AUTH_COOKIE_MAX_AGE,
  AUTH_COOKIE_NAME,
  getSession,
  signToken,
} from "@/lib/auth";
import { setUserAccountType } from "@/lib/account-type";
import { cleanPhoneNumber, slugify } from "@/lib/utils";

const upgradeSchema = z.object({
  // "buyer" = Student Buyer -> Non-Student Buyer
  // "vendor" = Student Vendor -> Non-Student Vendor OR Student Buyer -> Non-Student Vendor
  targetMode: z.enum(["buyer", "vendor"]).default("vendor"),
  businessName: z.string().trim().max(100).optional(),
  businessCategory: z.string().trim().max(80).optional(),
  businessAddress: z.string().trim().max(250).optional(),
  isRegisteredBusiness: z.boolean().optional(),
  cacNumber: z.string().trim().max(50).optional(),
  cacDocumentPath: z.string().trim().optional(),
  governmentIdType: z
    .enum([
      "nin",
      "voters_card",
      "drivers_license",
      "international_passport",
      "school_work_id",
    ])
    .optional(),
  idDocumentPath: z.string().trim().optional(),
  // Extra fields when a Student Buyer upgrades directly into a Non-Student Vendor Store
  storeName: z.string().trim().max(50).optional(),
  campusId: z.string().trim().optional(),
  whatsapp: z.string().trim().optional(),
  storeDescription: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to upgrade your account." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = upgradeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid upgrade details." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      include: { vendorProfile: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (user.role === "ADMIN" || user.role === "SUPERADMIN") {
      return NextResponse.json(
        { error: "Administrator accounts cannot be converted to non-student accounts." },
        { status: 400 }
      );
    }

    // =========================================================================
    // CASE 1: Existing Student Vendor -> Non-Student Vendor (sellerType: "guest")
    // =========================================================================
    if (user.vendorProfile) {
      if (user.vendorProfile.sellerType === "guest") {
        return NextResponse.json(
          { error: "Your vendor account is already a Non-Student account." },
          { status: 400 }
        );
      }

      if (!data.businessName || data.businessName.length < 2) {
        return NextResponse.json(
          { error: "Please enter your business or brand name (at least 2 characters)." },
          { status: 400 }
        );
      }
      if (!data.businessCategory) {
        return NextResponse.json(
          { error: "Please select your business category." },
          { status: 400 }
        );
      }
      if (!data.businessAddress || data.businessAddress.length < 5) {
        return NextResponse.json(
          { error: "Please enter your business or operating address." },
          { status: 400 }
        );
      }

      // Check campus guest-vendor policy
      const campusSetting = await prisma.campusSetting.findUnique({
        where: { campusId: user.vendorProfile.campusId },
      });
      if (campusSetting && !campusSetting.guestVendorsEnabled) {
        return NextResponse.json(
          {
            error:
              "Non-Student Vendor accounts are currently disabled for your assigned campus. Please contact support.",
          },
          { status: 403 }
        );
      }
      if (campusSetting) {
        const activeGuestCount = await prisma.vendorProfile.count({
          where: {
            campusId: user.vendorProfile.campusId,
            sellerType: "guest",
            status: "APPROVED",
          },
        });
        if (activeGuestCount >= campusSetting.guestVendorCap) {
          return NextResponse.json(
            {
              error:
                "Non-Student Vendor capacity for this campus has been reached. Please contact campus support.",
            },
            { status: 403 }
          );
        }
      }

      const updatedVendor = await prisma.vendorProfile.update({
        where: { id: user.vendorProfile.id },
        data: {
          sellerType: "guest",
          businessName: data.businessName,
          businessCategory: data.businessCategory,
          businessAddress: data.businessAddress,
          isRegisteredBusiness: Boolean(data.isRegisteredBusiness),
          cacNumber: data.cacNumber || null,
          cacDocumentPath: data.cacDocumentPath || null,
          ...(data.governmentIdType ? { governmentIdType: data.governmentIdType } : {}),
          ...(data.idDocumentPath ? { idDocumentPath: data.idDocumentPath } : {}),
          payoutDelayHours: user.vendorProfile.isTrustedSeller ? 48 : 72,
        },
        include: { campus: true },
      });

      await setUserAccountType(user.id, "non-student");

      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: "ACCOUNT_UPGRADED_TO_NON_STUDENT",
          entityType: "VendorProfile",
          entityId: updatedVendor.id,
          metadataJson: JSON.stringify({
            from: "student_vendor",
            to: "non_student_vendor",
            businessName: data.businessName,
            businessCategory: data.businessCategory,
            isRegisteredBusiness: Boolean(data.isRegisteredBusiness),
          }),
        },
      });

      revalidatePath("/dashboard");
      revalidatePath("/dashboard/settings");
      revalidatePath("/account");
      revalidatePath("/shop");
      revalidatePath("/vendors");
      revalidatePath(`/store/${updatedVendor.slug}`);

      return NextResponse.json({
        success: true,
        accountType: "non-student",
        sellerType: "guest",
        message:
          "Your store has been upgraded to a Non-Student Vendor account. All your products, orders, and reviews remain intact.",
        vendor: updatedVendor,
      });
    }

    // =========================================================================
    // CASE 2: Student Buyer -> Non-Student Buyer (instant account upgrade)
    // =========================================================================
    if (data.targetMode === "buyer") {
      await setUserAccountType(user.id, "non-student");

      await prisma.activityLog.create({
        data: {
          userId: user.id,
          action: "ACCOUNT_UPGRADED_TO_NON_STUDENT",
          entityType: "User",
          entityId: user.id,
          metadataJson: JSON.stringify({
            from: "student_buyer",
            to: "non_student_buyer",
          }),
        },
      });

      revalidatePath("/account");

      return NextResponse.json({
        success: true,
        accountType: "non-student",
        message:
          "Your account has been upgraded to a Non-Student Account. Your order history, wishlist, and profile remain intact.",
      });
    }

    // =========================================================================
    // CASE 3: Student Buyer -> Non-Student Vendor Store (direct upgrade)
    // =========================================================================
    const existingVendorAccount = await prisma.user.findFirst({
      where: {
        email: { equals: user.email, mode: "insensitive" },
        role: "VENDOR",
        id: { not: user.id },
      },
      select: { id: true },
    });

    if (existingVendorAccount) {
      return NextResponse.json(
        {
          error:
            "You already have a separate Vendor account with this email. Switch to Seller mode and upgrade from Store Settings.",
        },
        { status: 409 }
      );
    }

    const storeName = data.storeName || data.businessName || "";
    if (storeName.length < 2) {
      return NextResponse.json(
        { error: "Please provide a store or business name (at least 2 characters)." },
        { status: 400 }
      );
    }
    if (!data.businessCategory) {
      return NextResponse.json(
        { error: "Please select your business category." },
        { status: 400 }
      );
    }
    if (!data.businessAddress || data.businessAddress.length < 5) {
      return NextResponse.json(
        { error: "Please enter your business address." },
        { status: 400 }
      );
    }
    if (!data.campusId) {
      return NextResponse.json(
        { error: "Please select the primary campus you want to sell to." },
        { status: 400 }
      );
    }

    const cleanWhatsapp = cleanPhoneNumber(data.whatsapp || user.phone || "");
    if (!cleanWhatsapp || cleanWhatsapp.replace(/\D/g, "").length < 8) {
      return NextResponse.json(
        { error: "Please enter a valid WhatsApp phone number for your store." },
        { status: 400 }
      );
    }

    // Check campus guest-vendor policy
    const campusSetting = await prisma.campusSetting.findUnique({
      where: { campusId: data.campusId },
    });
    if (campusSetting && !campusSetting.guestVendorsEnabled) {
      return NextResponse.json(
        {
          error:
            "Non-Student Vendor accounts are currently disabled for the selected campus.",
        },
        { status: 403 }
      );
    }
    if (campusSetting) {
      const activeGuestCount = await prisma.vendorProfile.count({
        where: {
          campusId: data.campusId,
          sellerType: "guest",
          status: "APPROVED",
        },
      });
      if (activeGuestCount >= campusSetting.guestVendorCap) {
        return NextResponse.json(
          {
            error:
              "Non-Student Vendor capacity for the selected campus has been reached.",
          },
          { status: 403 }
        );
      }
    }

    // Generate unique store slug
    const baseSlug = slugify(storeName) || `store-${Date.now()}`;
    let finalSlug = baseSlug;
    let suffix = 1;
    while (
      await prisma.vendorProfile.findUnique({
        where: { slug: finalSlug },
        select: { id: true },
      })
    ) {
      finalSlug = `${baseSlug}-${suffix++}`;
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          role: "VENDOR",
          phone: cleanWhatsapp,
        },
      });

      const createdVendor = await tx.vendorProfile.create({
        data: {
          userId: user.id,
          campusId: data.campusId!,
          storeName,
          slug: finalSlug,
          storeDescription:
            data.storeDescription ||
            `${data.businessName || storeName} — verified off-campus merchant.`,
          whatsapp: cleanWhatsapp,
          sellerType: "guest",
          businessName: data.businessName || storeName,
          businessCategory: data.businessCategory!,
          businessAddress: data.businessAddress!,
          isRegisteredBusiness: Boolean(data.isRegisteredBusiness),
          cacNumber: data.cacNumber || null,
          cacDocumentPath: data.cacDocumentPath || null,
          governmentIdType: data.governmentIdType || null,
          idDocumentPath: data.idDocumentPath || null,
          payoutDelayHours: 72,
          status: "PENDING",
          verificationTier: data.idDocumentPath ? 2 : 1,
        },
      });

      return { updatedUser, createdVendor };
    });

    await setUserAccountType(user.id, "non-student");

    // Re-sign JWT session cookie with updated role = "VENDOR"
    const newToken = signToken({
      userId: result.updatedUser.id,
      email: result.updatedUser.email,
      role: "VENDOR",
    });
    cookies().set(AUTH_COOKIE_NAME, newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: AUTH_COOKIE_MAX_AGE,
      path: "/",
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: "ACCOUNT_UPGRADED_TO_NON_STUDENT",
        entityType: "VendorProfile",
        entityId: result.createdVendor.id,
        metadataJson: JSON.stringify({
          from: "student_buyer",
          to: "non_student_vendor",
          storeName,
          businessName: data.businessName || storeName,
          campusId: data.campusId,
        }),
      },
    });

    revalidatePath("/account");
    revalidatePath("/dashboard");
    revalidatePath("/vendors");

    return NextResponse.json({
      success: true,
      accountType: "non-student",
      role: "VENDOR",
      redirectUrl: "/dashboard",
      message:
        "Your account has been upgraded to a Non-Student Vendor Store! Redirecting to your Vendor Dashboard...",
    });
  } catch (error: any) {
    console.error("[Upgrade Account API] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to upgrade account. Please try again." },
      { status: 500 }
    );
  }
}
