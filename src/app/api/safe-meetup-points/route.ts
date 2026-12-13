import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isMockDataMode } from "@/config/data-mode";
import { getMockMeetupPoints } from "@/lib/mock-data/provider";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const vendorId = searchParams.get("vendorId");
    const campusId = searchParams.get("campusId");

    if (isMockDataMode()) {
      const mockResult = await getMockMeetupPoints(vendorId, campusId);
      return NextResponse.json(mockResult);
    }

    let targetCampusId = campusId;
    let vendorData: any = null;

    if (vendorId) {
      const selectFields = {
        id: true,
        sellerType: true,
        verificationTier: true,
        isTrustedSeller: true,
        isRegisteredBusiness: true,
        storeName: true,
        campusId: true,
        campus: {
          select: {
            id: true,
            name: true,
            city: true,
          },
        },
      };

      let vendor = await prisma.vendorProfile.findUnique({
        where: { id: vendorId },
        select: selectFields,
      });

      if (!vendor) {
        vendor = await prisma.vendorProfile.findUnique({
          where: { slug: vendorId },
          select: selectFields,
        });
      }

      if (vendor) {
        vendorData = vendor;
        targetCampusId = vendor.campusId;
      }
    }

    const meetupPoints = targetCampusId
      ? await prisma.safeMeetupPoint.findMany({
          where: { campusId: targetCampusId, active: true },
          orderBy: { name: "asc" },
          take: 50,
          select: {
            id: true,
            campusId: true,
            name: true,
            description: true,
            active: true,
          },
        })
      : [];

    return NextResponse.json(
      {
        vendor: vendorData,
        meetupPoints,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to fetch safe meetup points" },
      { status: 500 }
    );
  }
}
