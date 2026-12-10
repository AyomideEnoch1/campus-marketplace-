import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { CmsMarkdownRenderer } from "@/components/cms/CmsMarkdownRenderer";
import { getCachedCmsPageBySlug, getCachedSiteCms } from "@/lib/db/queries";
import { formatDate } from "@/lib/utils";

export const revalidate = 120;

interface DynamicCmsPageProps {
  params: { slug: string };
}

export async function generateMetadata({
  params,
}: DynamicCmsPageProps): Promise<Metadata> {
  const [page, cms] = await Promise.all([
    getCachedCmsPageBySlug(params.slug),
    getCachedSiteCms(),
  ]);

  if (!page) {
    return {
      title: `Page Not Found | ${cms.site_name || "ọjà"}`,
    };
  }

  return {
    title: page.metaTitle || `${page.title} | ${cms.site_name || "ọjà"}`,
    description:
      page.metaDescription ||
      page.content.replace(/[#*_>`-]/g, "").slice(0, 155),
  };
}

export default async function DynamicCmsPage({ params }: DynamicCmsPageProps) {
  const page = await getCachedCmsPageBySlug(params.slug);

  if (!page) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-neutral-50/60 py-12 px-4">
      <div className="container mx-auto max-w-3xl bg-white rounded-3xl border border-neutral-200/80 shadow-xs p-6 sm:p-10 space-y-6 text-neutral-800">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-neutral-950 tracking-tight">
            {page.title}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Last updated: {formatDate(page.updatedAt)}
          </p>
        </div>

        <CmsMarkdownRenderer content={page.content} />
      </div>
    </div>
  );
}
