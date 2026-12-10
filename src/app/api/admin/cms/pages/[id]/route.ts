export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const { title, slug, content, isPublished, metaTitle, metaDescription } = body;

    const existing = await prisma.page.findUnique({
      where: { id: params.id },
      select: { slug: true },
    });

    const normalizedSlug = slug
      ? String(slug)
          .toLowerCase()
          .trim()
          .replace(/^\/+/, "")
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "")
      : undefined;

    const updated = await prisma.page.update({
      where: { id: params.id },
      data: {
        ...(title ? { title: String(title).trim() } : {}),
        ...(normalizedSlug ? { slug: normalizedSlug } : {}),
        ...(content !== undefined ? { content: String(content) } : {}),
        ...(isPublished !== undefined ? { isPublished: Boolean(isPublished) } : {}),
        ...(metaTitle !== undefined
          ? { metaTitle: metaTitle ? String(metaTitle).trim() : null }
          : {}),
        ...(metaDescription !== undefined
          ? { metaDescription: metaDescription ? String(metaDescription).trim() : null }
          : {}),
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: admin.id,
        action: "PAGE_UPDATED",
        entityType: "Page",
        entityId: updated.id,
        metadataJson: JSON.stringify({ title: updated.title, slug: updated.slug }),
      },
    });

    revalidateTag("cms-pages");
    revalidatePath("/", "layout");
    revalidatePath(`/${updated.slug}`);
    if (existing?.slug && existing.slug !== updated.slug) {
      revalidatePath(`/${existing.slug}`);
    }

    return NextResponse.json({ success: true, page: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update page" },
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

    const deleted = await prisma.page.delete({
      where: { id: params.id },
    });

    await prisma.activityLog.create({
      data: {
        userId: admin.id,
        action: "PAGE_DELETED",
        entityType: "Page",
        entityId: params.id,
        metadataJson: JSON.stringify({ title: deleted.title, slug: deleted.slug }),
      },
    });

    revalidateTag("cms-pages");
    revalidatePath("/", "layout");
    revalidatePath(`/${deleted.slug}`);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete page" },
      { status: error.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
