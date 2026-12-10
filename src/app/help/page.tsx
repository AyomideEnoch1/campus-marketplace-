import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Mail, ShieldCheck, Package } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { CmsMarkdownRenderer } from "@/components/cms/CmsMarkdownRenderer";
import { HelpCenterClient } from "@/components/help/HelpCenterClient";
import { getCachedCmsPageBySlug, getCachedSiteCms } from "@/lib/db/queries";
import { isCmsFlagEnabled, parseHelpFaqs } from "@/lib/cms";
import { buildWhatsAppUrl } from "@/lib/utils";

export const revalidate = 120;

export async function generateMetadata(): Promise<Metadata> {
  const [cmsPage, cms] = await Promise.all([
    getCachedCmsPageBySlug("help"),
    getCachedSiteCms(),
  ]);
  return {
    title:
      cmsPage?.metaTitle ||
      `Help & Support Center | ${cms.site_name || "Ọjà"} Campus Market Square`,
    description:
      cmsPage?.metaDescription ||
      "Get help with buying, escrow protection, 24-hour disputes, student storefronts, and campus safety on Ọjà.",
  };
}

export default async function HelpPage() {
  const [cms, cmsPage] = await Promise.all([
    getCachedSiteCms(),
    getCachedCmsPageBySlug("help"),
  ]);

  const supportEmail = cms.support_email || "support@ojacampusmarketsquare.com";
  const helpFaqs = parseHelpFaqs(cms.help_faqs_json);
  const showTicketForm = isCmsFlagEnabled(cms.help_show_ticket_form, true);
  const supportWhatsAppUrl =
    buildWhatsAppUrl(
      cms.support_phone,
      "Hello Ọjà Support, I need assistance with the campus marketplace."
    ) || cms.community_whatsapp_url;

  return (
    <div className="min-h-screen bg-white text-neutral-900 font-sans">
      {/* ========================================================= */}
      {/* EDITORIAL SPLIT HERO                                      */}
      {/* ========================================================= */}
      <section className="border-b border-neutral-200 bg-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-start">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-emerald-700 font-bold">
                {cms.help_hero_badge}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-neutral-950 tracking-tight leading-[1.08]">
                {cms.help_hero_title}
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl">
                {cms.help_hero_subtitle}
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <a
                  href="#contact-support"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>Submit a Support Request</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <Link
                  href="/orders"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-neutral-50 text-neutral-950 border border-neutral-300 hover:border-neutral-950 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>Track an Order</span>
                </Link>
              </div>
            </div>

            {/* Right Quick Channels Ledger */}
            <div className="lg:col-span-5 border border-neutral-200 divide-y divide-neutral-200 bg-[#FAFAF8]">
              <a
                href={supportWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-white transition-colors group"
              >
                <div className="flex items-center gap-3.5">
                  <WhatsAppIcon className="w-5 h-5 fill-[#25D366] shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-neutral-950">
                      WhatsApp Support &amp; Community
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Fastest way to reach campus support
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-950 shrink-0" />
              </a>

              <a
                href={`mailto:${supportEmail}`}
                className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-white transition-colors group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Mail className="w-5 h-5 text-neutral-800 stroke-[1.6] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-neutral-950">
                      Email Support Desk
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {supportEmail}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-950 shrink-0" />
              </a>

              <Link
                href="/safety"
                className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-white transition-colors group"
              >
                <div className="flex items-center gap-3.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 stroke-[1.6] shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-neutral-950">
                      Campus Anti-Scam &amp; Meetup Guide
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Essential rules for safe campus handovers
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-950 shrink-0" />
              </Link>

              <Link
                href="/orders"
                className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-white transition-colors group"
              >
                <div className="flex items-center gap-3.5">
                  <Package className="w-5 h-5 text-neutral-800 stroke-[1.6] shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-neutral-950">
                      Order Tracking &amp; 24h Disputes
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Confirm delivery or raise an escrow dispute
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-950 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Optional CMS Notice / Office Hours (Editable via /admin/cms/pages -> "help") */}
      {cmsPage?.content && (
        <section className="border-b border-neutral-200 bg-white py-8">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-l-2 border-emerald-700 pl-5 sm:pl-6 max-w-3xl">
              <CmsMarkdownRenderer content={cmsPage.content} />
            </div>
          </div>
        </section>
      )}

      {/* Interactive Search, Topic Matrix, FAQ Accordion & Ticket Form */}
      <HelpCenterClient
        supportEmail={supportEmail}
        faqs={helpFaqs}
        responseTime={cms.help_response_time}
        showTicketForm={showTicketForm}
      />

      {/* ========================================================= */}
      {/* POLICIES & RESOURCES STRIP                                */}
      {/* ========================================================= */}
      <section className="bg-white border-t border-neutral-200 py-8 sm:py-10">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <span className="uppercase tracking-[0.14em] font-bold text-neutral-400">
            Platform Policies &amp; Guides
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 font-semibold text-neutral-800">
            <Link
              href="/safety"
              className="hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300"
            >
              Safety Guide
            </Link>
            <Link
              href="/vendor-guidelines"
              className="hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300"
            >
              Seller Code of Conduct
            </Link>
            <Link
              href="/terms"
              className="hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300"
            >
              Terms of Service
            </Link>
            <Link
              href="/privacy"
              className="hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300"
            >
              Privacy Policy
            </Link>
            <Link
              href="/about"
              className="hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300"
            >
              About Ọjà
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
