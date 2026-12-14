import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { InvestorReturnPreviewClient } from "@/components/investors/InvestorReturnPreviewClient";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Investor & Partner Return Preview | ọjà",
  description:
    "Interactive visual return, ownership, and exit scenario preview for Ọjà Campus Market Square investors and strategic partners.",
};

async function getPublicTractionStats() {
  try {
    const [campuses, vendors, products] = await Promise.all([
      prisma.campus.count({ where: { isActive: true } }),
      prisma.vendorProfile.count({ where: { status: "APPROVED" } }),
      prisma.product.count({ where: { status: "PUBLISHED" } }),
    ]);
    return { campuses, vendors, products };
  } catch {
    return { campuses: 30, vendors: 0, products: 0 };
  }
}

export default async function InvestorsPreviewPage() {
  const liveStats = await getPublicTractionStats();
  return <InvestorReturnPreviewClient liveStats={liveStats} />;
}
