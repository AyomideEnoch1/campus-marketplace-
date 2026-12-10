"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Heart, Mail } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { SiteLogo } from "@/components/common/SiteLogo";
import { useCustomCmsPages, useSiteCms } from "@/lib/branding-context";
import { isCmsFlagEnabled } from "@/lib/cms";

export function Footer() {
  const pathname = usePathname();
  const cms = useSiteCms();
  const customPages = useCustomCmsPages();

  // Hide footer completely on chat / messages pages and admin dashboard
  if (
    !pathname ||
    pathname.startsWith("/messages") ||
    pathname.startsWith("/dashboard/messages") ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  // Remove footer on mobile screen for vendor dashboard pages (e.g. overview page)
  const isDashboard = pathname?.startsWith("/dashboard");
  const showCommunityBanner = isCmsFlagEnabled(cms.community_banner_enabled, true);
  const whatsappInviteUrl =
    cms.community_whatsapp_url ||
    "https://chat.whatsapp.com/JayElX9hkHxI0aikwX4aHH";

  return (
    <footer
      className={`bg-gradient-to-b from-neutral-50 via-emerald-50/25 to-neutral-100/80 text-neutral-600 pt-16 pb-24 md:pb-12 border-t border-neutral-200/80 transition-colors ${
        isDashboard ? "hidden md:block" : ""
      }`}
    >
      <div className="container mx-auto px-4">
        {/* Contact / Join Family Banner */}
        {showCommunityBanner && (
          <div className="mb-12 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-emerald-950 via-neutral-900 to-emerald-900 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden border border-emerald-800/40">
            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="space-y-1.5 max-w-xl relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                <WhatsAppIcon className="w-3.5 h-3.5 fill-[#25D366]" />
                <span>{cms.community_badge}</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {cms.community_title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {cms.community_description}
              </p>
            </div>
            <a
              href={whatsappInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-950/40 transition-all hover:scale-[1.02] active:scale-[0.98] shrink-0 relative z-10 w-full sm:w-auto"
            >
              <WhatsAppIcon className="w-5 h-5 fill-current" />
              <span>{cms.community_cta_label}</span>
            </a>
          </div>
        )}

        {/* Main Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link prefetch={false} href="/" className="inline-flex items-center group">
              <SiteLogo size="lg" imgClassName="group-hover:scale-105" />
            </Link>
            <p className="text-sm text-neutral-600 max-w-sm leading-relaxed">
              {cms.footer_brand_description}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <a
                href={whatsappInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 font-bold text-xs transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 fill-[#25D366]" />
                <span>{cms.community_cta_label} on WhatsApp</span>
              </a>
              {cms.support_email && (
                <a
                  href={`mailto:${cms.support_email}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200 font-semibold text-xs transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{cms.support_email}</span>
                </a>
              )}
            </div>
          </div>

          {/* Marketplace Categories */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
              Marketplace
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link prefetch={false}
                  href="/shop?category=fashion"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Fashion &amp; Streetwear
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/shop?category=electronics"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Laptops &amp; Gadgets
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/shop?category=hostel-essentials"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Hostel Living Essentials
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/shop?category=books-academics"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Textbooks &amp; Past Qs
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/shop"
                  className="hover:text-emerald-800 transition-colors font-semibold text-emerald-600"
                >
                  View All Products &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Student Sellers */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
              For Vendors
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link prefetch={false}
                  href="/auth/register?role=vendor"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Register as Student Seller
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/dashboard"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Vendor Dashboard
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/vendor-guidelines"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Seller Code of Conduct
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/ambassador"
                  className="hover:text-emerald-700 transition-colors font-medium text-emerald-600"
                >
                  Campus Ambassador Hub &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Safety, Legal & Dynamic Custom CMS Pages */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
              Trust &amp; Community
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link prefetch={false}
                  href="/about"
                  className="hover:text-emerald-700 transition-colors"
                >
                  About Platform
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/help"
                  className="hover:text-emerald-700 transition-colors font-semibold text-neutral-800"
                >
                  Help &amp; Support Center
                </Link>
              </li>
              <li>
                <a
                  href={whatsappInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-600 hover:text-emerald-700 font-semibold transition-colors"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 fill-[#25D366] shrink-0" />
                  <span>{cms.community_cta_label}</span>
                </a>
              </li>
              <li>
                <Link prefetch={false}
                  href="/safety"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Campus Anti-Scam Guide
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/terms"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link prefetch={false}
                  href="/privacy"
                  className="hover:text-emerald-700 transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              {customPages.map((p) => (
                <li key={p.slug}>
                  <Link prefetch={false}
                    href={`/${p.slug}`}
                    className="hover:text-emerald-700 transition-colors"
                  >
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Safety Disclaimer Banner */}
        <div className="p-4 rounded-2xl bg-white border border-emerald-100 text-xs text-neutral-700 flex flex-col md:flex-row md:items-center justify-between gap-3 mb-8 shadow-xs">
          <p className="leading-relaxed">
            <span className="inline-flex items-center gap-1.5 font-bold text-neutral-900 mr-1.5 align-middle">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              {cms.footer_safety_title}
            </span>
            {cms.footer_safety_text}
          </p>
          <Link prefetch={false}
            href="/safety"
            className="text-emerald-600 hover:text-emerald-700 hover:underline shrink-0 font-semibold self-start md:self-auto"
          >
            Read Safety Tips &rarr;
          </Link>
        </div>

        {/* Bottom Sub-bar */}
        <div className="pt-6 border-t border-neutral-200/80 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>
            &copy; {new Date().getFullYear()} {cms.footer_copyright_text}
          </p>
          <p className="flex items-center gap-1">
            {cms.footer_made_with_text} with{" "}
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          </p>
        </div>
      </div>
    </footer>
  );
}
