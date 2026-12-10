import { prisma } from "@/lib/prisma";
import { PagesCmsEditor } from "./PagesCmsEditor";

export const dynamic = "force-dynamic";

export default async function AdminCmsPagesPage() {
  const pages = await prisma.page.findMany({
    orderBy: { title: "asc" },
  });

  const serializedPages = pages.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight">
          Content Pages &amp; Legal Policies (CMS)
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Customize built-in platform pages (About, Safety, Terms, Privacy, Seller Code of Conduct) or publish new custom pages that automatically go live at <code>/your-slug</code> and link in the footer.
        </p>
      </div>

      <PagesCmsEditor initialPages={serializedPages} />
    </div>
  );
}
