import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserCampus } from "@/lib/user-campus";
import { getUserAccountType } from "@/lib/account-type";
import { AccountClient } from "./AccountClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Account | ọjà Marketplace",
  description: "Manage your campus account profile, contact information, and order history.",
};

export default async function AccountPage() {
  const session = await getSession();

  if (!session) {
    redirect("/auth/login?redirect=/account");
  }

  const [user, userCampus, availableCampuses] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.id },
      include: {
        vendorProfile: {
          include: {
            campus: true,
          },
        },
        orders: {
          orderBy: { createdAt: "desc" },
          take: 3,
          include: {
            vendor: {
              select: {
                storeName: true,
              },
            },
            items: {
              include: {
                product: {
                  select: {
                    title: true,
                    images: {
                      take: 1,
                      select: { url: true },
                    },
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            orders: true,
            favorites: true,
            productReviews: true,
          },
        },
      },
    }),
    getUserCampus(session.id),
    prisma.campus.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        city: true,
        slug: true,
      },
    }),
  ]);

  if (!user) {
    redirect("/auth/login");
  }

  const accountType = await getUserAccountType(
    user.id,
    user.vendorProfile?.sellerType
  );

  const sanitizedUser = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    accountType,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    campus: userCampus,
    vendorProfile: user.vendorProfile
      ? {
          id: user.vendorProfile.id,
          storeName: user.vendorProfile.storeName,
          slug: user.vendorProfile.slug,
          status: user.vendorProfile.status,
          sellerType: user.vendorProfile.sellerType,
          businessName: user.vendorProfile.businessName,
          businessCategory: user.vendorProfile.businessCategory,
          businessAddress: user.vendorProfile.businessAddress,
          isRegisteredBusiness: user.vendorProfile.isRegisteredBusiness,
          whatsapp: user.vendorProfile.whatsapp,
          campusId: user.vendorProfile.campusId,
          campus: user.vendorProfile.campus
            ? {
                id: user.vendorProfile.campus.id,
                name: user.vendorProfile.campus.name,
                city: user.vendorProfile.campus.city,
              }
            : null,
        }
      : null,
    orders: user.orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      totalAmount: o.totalAmount,
      status: o.status,
      createdAt: o.createdAt,
      vendor: {
        storeName: o.vendor.storeName,
      },
      items: o.items.map((i) => ({
        id: i.id,
        quantity: i.quantity,
        product: {
          title: i.product.title,
          images: i.product.images,
        },
      })),
    })),
    favoritesCount: user._count.favorites,
    reviewsCount: user._count.productReviews,
    totalOrdersCount: user._count.orders,
  };

  return (
    <AccountClient
      initialUser={sanitizedUser}
      availableCampuses={availableCampuses}
    />
  );
}
