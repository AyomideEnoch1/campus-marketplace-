export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ALL_CMS_SETTING_KEYS } from "@/lib/cms";

const ALLOWED_KEYS = new Set<string>(ALL_CMS_SETTING_KEYS as string[]);

export async function GET() {
  try {
    const settings = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: ALL_CMS_SETTING_KEYS as string[],
        },
      },
    });

    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    return NextResponse.json(settingsMap);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();

    const updates = Object.entries(body).filter(([key]) =>
      ALLOWED_KEYS.has(key)
    );

    if (updates.length === 0) {
      return NextResponse.json(
        { error: "No valid CMS fields provided" },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      updates.map(([key, value]) =>
        prisma.siteSetting.upsert({
          where: { key },
          update: { value: String(value ?? "") },
          create: {
            key,
            value: String(value ?? ""),
            description: `Site CMS setting: ${key}`,
          },
        })
      )
    );

    await prisma.activityLog.create({
      data: {
        userId: admin.id,
        action: "SITE_CMS_UPDATED",
        entityType: "SiteSetting",
        metadataJson: JSON.stringify({
          updatedKeys: updates.map(([key]) => key),
        }),
      },
    });

    // Revalidate all cached CMS data across every public page & layout
    revalidateTag("site-settings");
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/vendors");
    revalidatePath("/campuses");
    revalidatePath("/about");
    revalidatePath("/help");
    revalidatePath("/safety");

    return NextResponse.json({ success: true, updatedCount: updates.length });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to save CMS settings" },
      { status: error.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
