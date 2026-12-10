import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { CmsMarkdownRenderer } from "@/components/cms/CmsMarkdownRenderer";
import { getCachedCmsPageBySlug } from "@/lib/db/queries";
import { formatDate } from "@/lib/utils";

export const revalidate = 120;

export async function generateMetadata(): Promise<Metadata> {
  const cmsPage = await getCachedCmsPageBySlug("privacy");
  return {
    title: cmsPage?.metaTitle || "Privacy Policy | ọjà",
    description:
      cmsPage?.metaDescription ||
      "How ọjà collects, secures, and protects student buyer and vendor information.",
  };
}

export default async function PrivacyPage() {
  const cmsPage = await getCachedCmsPageBySlug("privacy");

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
            {cmsPage?.title || "Privacy Policy"}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Last updated:{" "}
            {cmsPage ? formatDate(cmsPage.updatedAt) : "November 2026"}
          </p>
        </div>

        {cmsPage?.content ? (
          <CmsMarkdownRenderer content={cmsPage.content} />
        ) : (
          <div className="space-y-4 text-xs sm:text-sm text-neutral-600 leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-bold text-base text-neutral-900">
                Information We Collect
              </h2>
              <p>
                We collect your name, campus affiliation, email address,
                phone/WhatsApp number, and store information to facilitate
                smooth communications between student buyers and student
                vendors.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-bold text-base text-neutral-900">
                Data Security
              </h2>
              <p>
                Your passwords are cryptographically hashed using
                industry-standard bcrypt. We never sell student data or share
                contact details with unauthorized third parties.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
