import Link from "next/link";
import type { Metadata } from "next";
import {
  ShoppingBag,
  Store,
  Search,
  Lock,
  Award,
  ArrowUpRight,
  ShieldCheck,
  Check,
  Minus,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { CmsMarkdownRenderer } from "@/components/cms/CmsMarkdownRenderer";
import { AboutHowItWorksTabs } from "@/components/about/AboutHowItWorksTabs";
import {
  getCachedCmsPageBySlug,
  getCachedSiteCms,
  getCachedSiteLiveStats,
} from "@/lib/db/queries";
import { isCmsFlagEnabled } from "@/lib/cms";

export const revalidate = 120;

export async function generateMetadata(): Promise<Metadata> {
  const [cmsPage, cms] = await Promise.all([
    getCachedCmsPageBySlug("about"),
    getCachedSiteCms(),
  ]);
  return {
    title:
      cmsPage?.metaTitle ||
      `About ${cms.site_name || "Ọjà"} Campus Market Square | Student Marketplace`,
    description: cmsPage?.metaDescription || cms.about_hero_subtitle,
  };
}

export default async function AboutPage() {
  const [cms, cmsPage, liveStats] = await Promise.all([
    getCachedSiteCms(),
    getCachedCmsPageBySlug("about"),
    getCachedSiteLiveStats(),
  ]);

  const showCommunity = isCmsFlagEnabled(cms.community_banner_enabled, true);
  const showTeam = isCmsFlagEnabled(cms.about_show_team, true);
  const storyParagraphs = cms.about_story_body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const stats = [
    {
      label: "Active Campuses",
      value: `${Math.max(liveStats.campuses, 3)}+`,
    },
    {
      label: "Students Connected",
      value: `${Math.max(liveStats.users, 250).toLocaleString()}+`,
    },
    {
      label: "Verified Sellers",
      value: `${Math.max(liveStats.vendors, 50).toLocaleString()}+`,
    },
    {
      label: "Products Listed",
      value: `${Math.max(liveStats.products, 500).toLocaleString()}+`,
    },
    {
      label: "Campus Orders",
      value: `${Math.max(liveStats.orders, 1200).toLocaleString()}+`,
    },
  ];

  const offerings = [
    {
      index: "01",
      icon: ShoppingBag,
      title: "Student-to-Student Marketplace",
      desc: "Textbooks, laptops, phones, thrift streetwear, hostel appliances, and everyday campus services in one organized catalog.",
    },
    {
      index: "02",
      icon: Store,
      title: "Verified Campus Storefronts",
      desc: "Student entrepreneurs launch a custom store link with 4 layout templates—Grid, List, Showcase, and Lookbook—plus custom branding.",
    },
    {
      index: "03",
      icon: Search,
      title: "Smart Campus Discovery",
      desc: "Filter listings by university, category, condition, and budget, or explore Trending Campus Drops ranked from live student demand.",
    },
    {
      index: "04",
      icon: WhatsAppIcon,
      title: "Direct WhatsApp Ordering",
      desc: "Message verified vendors directly on WhatsApp in one tap, with product name, price, and link pre-filled for fast negotiation.",
    },
    {
      index: "05",
      icon: Lock,
      title: "Escrow & 24-Hour Dispute Window",
      desc: "Online payments are held securely until delivery confirmation, giving buyers a 24-hour inspection window to confirm or raise a dispute.",
    },
    {
      index: "06",
      icon: Award,
      title: "Campus Ambassador Program",
      desc: "Students earn direct cash bounties by onboarding peers and vendors with custom QR flyers and live referral tracking.",
    },
  ];

  const whyChooseBenefits = [
    {
      title: "Campus-Focused",
      desc: "Built around Nigerian university communities so buyers and sellers are within walking distance.",
    },
    {
      title: "Student-Friendly Pricing",
      desc: "Naira pricing, peer-to-peer deals, and zero interstate courier markups for items two hostels away.",
    },
    {
      title: "Built for Student Brands",
      desc: "Equips student creatives, thrifters, and tech vendors with a real online storefront and payout wallet.",
    },
    {
      title: "Fast, Frictionless Flow",
      desc: "Browse by campus, save wishlists, track orders in real time, and chat sellers on WhatsApp in seconds.",
    },
    {
      title: "Verified & Moderated",
      desc: "Admin vendor review, verified-buyer-only reviews, and active moderation deter scams and fake listings.",
    },
    {
      title: "Safe Campus Handovers",
      desc: "Every university hub recommends daylight public meetup spots like the Library quad, SUB, and faculty foyers.",
    },
  ];

  const trustMeasures = [
    {
      index: "01",
      title: "Verified Seller Review",
      desc: "New vendors submit their campus details along with student ID or business verification documents for admin review before their storefront goes live.",
    },
    {
      index: "02",
      title: "Escrow Protection & 24-Hour Dispute Window",
      desc: "Escrow payments remain protected until delivery is confirmed. Buyers have a structured 24-hour window after delivery to inspect items or open an admin-mediated dispute.",
    },
    {
      index: "03",
      title: "Designated Campus Meetup Points",
      desc: "We encourage daylight in-person handovers at busy, well-known university landmarks—such as the Library quad, Student Union Building, or faculty foyers.",
    },
    {
      index: "04",
      title: "Community Guidelines, Reviews & Reporting",
      desc: "Only verified buyers can post product reviews. Contraband, counterfeit goods, and deceptive listings are strictly prohibited and can be flagged directly to campus admins.",
    },
    {
      index: "05",
      title: "Privacy & Account Security",
      desc: "Passwords are encrypted with industry-standard bcrypt hashing, and we never sell student contact details or share personal data with unauthorized third parties.",
    },
  ];

  const founderInitials = (cms.about_founder_name || "Ọjà")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="min-h-screen bg-white text-neutral-900 font-sans">
      {/* ========================================================= */}
      {/* 1. EDITORIAL SPLIT HERO                                   */}
      {/* ========================================================= */}
      <section className="border-b border-neutral-200 bg-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-emerald-700 font-bold">
                {cms.about_hero_badge}
              </p>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-extrabold text-neutral-950 tracking-tight leading-[1.08]">
                {cms.about_hero_title}
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-neutral-600 leading-relaxed max-w-xl">
                {cms.about_hero_subtitle}
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-neutral-950 hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>Browse Marketplace</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/auth/register?role=vendor"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white hover:bg-neutral-50 text-neutral-950 border border-neutral-300 hover:border-neutral-950 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>Start Selling on Campus</span>
                </Link>
              </div>
            </div>

            {/* Right Editorial Photography */}
            <div className="lg:col-span-5">
              <div className="grid grid-cols-12 gap-2.5 sm:gap-3">
                <div className="col-span-7 sm:col-span-8 relative aspect-[4/5] overflow-hidden bg-neutral-100 border border-neutral-200">
                  <img
                    src={cms.about_hero_image_1}
                    alt="University students collaborating on campus"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="col-span-5 sm:col-span-4 flex flex-col gap-2.5 sm:gap-3">
                  <div className="relative flex-1 min-h-[110px] sm:min-h-[140px] overflow-hidden bg-neutral-100 border border-neutral-200">
                    <img
                      src={cms.about_hero_image_2}
                      alt="Student entrepreneur managing digital store"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 sm:p-4 bg-[#0D1F18] text-white flex flex-col justify-between gap-3 min-h-[105px] sm:min-h-[120px]">
                    <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-emerald-300">
                      {cms.about_hero_caption_tag}
                    </span>
                    <p className="text-[11px] sm:text-xs font-semibold leading-snug text-neutral-100">
                      {cms.about_hero_caption_text}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. ARCHITECTURAL STATS STRIP                              */}
      {/* ========================================================= */}
      <section className="border-b border-neutral-200 bg-[#FAFAF8]">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-neutral-200 border-x border-neutral-200">
            {stats.map((s, i) => (
              <div
                key={i}
                className={`bg-[#FAFAF8] py-6 sm:py-8 lg:py-9 px-4 sm:px-6 ${
                  i === stats.length - 1 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <p className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-950 tracking-tight">
                  {s.value}
                </p>
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.1em] font-semibold text-neutral-500 mt-1.5">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. OUR STORY (Editorial Magazine Two-Column)              */}
      {/* ========================================================= */}
      <section className="py-12 sm:py-16 lg:py-24 bg-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14">
            {/* Left Label & Heading */}
            <div className="lg:col-span-4 space-y-2.5 sm:space-y-3">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                01 / Our Story
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                {cms.about_story_title}
              </h2>
            </div>

            {/* Right Narrative + Crisp Comparison */}
            <div className="lg:col-span-8 space-y-8 sm:space-y-10">
              <div className="space-y-4 text-sm sm:text-base text-neutral-600 leading-[1.75]">
                {storyParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              {/* Seamless CMS Editorial Continuation (if customized in /admin/cms/pages -> "about") */}
              {cmsPage?.content && (
                <div className="pt-6 border-t border-neutral-200">
                  <CmsMarkdownRenderer content={cmsPage.content} />
                </div>
              )}

              {/* Sharp Before vs After Comparison Table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 border border-neutral-200 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
                <div className="p-5 sm:p-6 bg-[#FAFAF8] space-y-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-500 font-bold">
                    Before Ọjà
                  </p>
                  <ul className="space-y-3 text-xs sm:text-sm text-neutral-600">
                    <li className="flex items-start gap-2.5">
                      <Minus className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                      <span>
                        Hunting through scattered WhatsApp statuses to find a seller
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Minus className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                      <span>
                        Sending upfront transfers to unverified strangers with no recourse
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Minus className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                      <span>
                        Paying off-campus dispatch fees for items sold two hostels away
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="p-5 sm:p-6 bg-white space-y-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-emerald-700 font-bold">
                    With Ọjà Campus Market Square
                  </p>
                  <ul className="space-y-3 text-xs sm:text-sm text-neutral-900">
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        Searchable catalog filtered by university, category, and budget
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        Admin-verified student stores, escrow protection, and 24h dispute window
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        1-tap WhatsApp seller chat and safe daylight campus pickup hubs
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 4. MISSION & VISION (Full-Bleed Architectural Split)      */}
      {/* ========================================================= */}
      <section className="border-y border-neutral-200">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          {/* Left: Mission */}
          <div className="bg-[#F6F6F3] px-5 sm:px-10 lg:px-16 py-12 sm:py-16 lg:py-20 flex flex-col justify-between">
            <div className="max-w-lg lg:ml-auto space-y-4 sm:space-y-5">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-emerald-800 font-bold">
                Mission / Today
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                {cms.about_mission_title}
              </h2>
              <p className="text-sm sm:text-base text-neutral-700 leading-[1.75]">
                {cms.about_mission_body}
              </p>
            </div>
          </div>

          {/* Right: Vision */}
          <div className="bg-[#0D1F18] text-white px-5 sm:px-10 lg:px-16 py-12 sm:py-16 lg:py-20 flex flex-col justify-between">
            <div className="max-w-lg space-y-4 sm:space-y-5">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-emerald-400 font-bold">
                Vision / Future
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                {cms.about_vision_title}
              </h2>
              <p className="text-sm sm:text-base text-neutral-300 leading-[1.75]">
                {cms.about_vision_body}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 5. WHAT WE OFFER (Swiss Hairline Grid — 3x2)              */}
      {/* ========================================================= */}
      <section className="py-12 sm:py-16 lg:py-24 bg-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 space-y-8 sm:space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2.5 sm:space-y-3 max-w-2xl">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                02 / What We Offer
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                Everything students need to buy, sell, and earn on campus.
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-950 hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300 hover:decoration-emerald-700 shrink-0 self-start md:self-auto"
            >
              <span>Explore live catalog</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-neutral-200 border border-neutral-200">
            {offerings.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.index}
                  className="bg-white p-6 sm:p-7 lg:p-8 flex flex-col justify-between gap-5 sm:gap-6 hover:bg-[#FAFAF8] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wider text-neutral-400">
                      {item.index}
                    </span>
                    <Icon className="w-5 h-5 text-neutral-900 stroke-[1.6]" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base sm:text-lg font-bold text-neutral-950 tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 6. HOW TO NAVIGATE ỌJÀ (Interactive Tabbed Walkthrough)   */}
      {/* ========================================================= */}
      <section className="py-12 sm:py-16 lg:py-24 bg-[#FAFAF8] border-y border-neutral-200">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 space-y-12 sm:space-y-16">
          {/* Who Can Trade: Student & Non-Student Accounts */}
          <div className="space-y-6 sm:space-y-8">
            <div className="space-y-2.5 sm:space-y-3 max-w-2xl">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                03 / Who Can Use Ọjà
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                Built for students first—open to verified non-student buyers and sellers.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-neutral-200 border border-neutral-200">
              <div className="bg-white p-6 sm:p-7 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                    Buyers &middot; On-Campus &amp; Community
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-neutral-950">
                  Student &amp; Non-Student Buyers
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  <strong>Student Buyers</strong> browse campus-specific deals around their hostels and faculties with zero interstate delivery stress.{" "}
                  <strong>Non-Student Buyers</strong>—including alumni, university staff, parents, and local residents—can shop freely across any listed university without a matriculation number, with full WhatsApp seller access and escrow protection.
                </p>
              </div>

              <div className="bg-white p-6 sm:p-7 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                    Sellers &middot; Verified Merchants
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-neutral-950">
                  Student &amp; Non-Student Vendors
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  <strong>Student Vendors</strong> operate verified peer storefronts right inside their university.{" "}
                  <strong>Non-Student Vendors</strong> (verified off-campus businesses, alumni brands, and local merchants) can also onboard onto partner campuses under quality-controlled guest-seller caps—and graduated students can upgrade their Student Account to a Non-Student Account anytime without losing their history.
                </p>
              </div>
            </div>

            {/* Vendor Activation, Access Codes & Operational Policies */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 border border-neutral-200">
              <div className="bg-white p-5 sm:p-6 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                  Activation Code
                </p>
                <h4 className="text-sm font-bold text-neutral-950">
                  Founding Vendor Coupons
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Invited or early-access sellers can redeem an admin-issued Activation Code inside{" "}
                  <Link href="/dashboard/activate" className="underline underline-offset-2 text-neutral-900 hover:text-emerald-700">
                    Store Activation
                  </Link>{" "}
                  to unlock full publishing and storefront access without paying the standard onboarding fee.
                </p>
              </div>

              <div className="bg-white p-5 sm:p-6 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                  Standard Access
                </p>
                <h4 className="text-sm font-bold text-neutral-950">
                  Annual Vendor Access Pass
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Sellers without an activation code can activate full store entitlements—product publishing, custom storefront layouts, timed promotions, and payout access—via Standard Vendor Access.
                </p>
              </div>

              <div className="bg-white p-5 sm:p-6 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                  Verification Gate
                </p>
                <h4 className="text-sm font-bold text-neutral-950">
                  Admin Approval &amp; Bank Match
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Every Student and Non-Student store passes admin moderation before going public, and vendor bank accounts are name-verified via Flutterwave before escrow payouts are released.
                </p>
              </div>

              <div className="bg-white p-5 sm:p-6 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                  Account Continuity
                </p>
                <h4 className="text-sm font-bold text-neutral-950">
                  Student &rarr; Non-Student Upgrade
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Graduating soon? Students can seamlessly upgrade from a Student Account to a Non-Student Account from Account or Vendor Settings while keeping all orders, reviews, and storefront history.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Role Walkthrough */}
          <div className="space-y-6 sm:space-y-8 pt-6 border-t border-neutral-200">
            <div className="space-y-2.5 sm:space-y-3 max-w-2xl">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                Role Guides
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                A clear path for student &amp; non-student buyers, vendors, and ambassadors.
              </h2>
            </div>

            <AboutHowItWorksTabs />
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 6B. END-TO-END BUYER ↔ SELLER TRANSACTION WORKFLOW        */}
      {/* ========================================================= */}
      <section className="py-12 sm:py-16 lg:py-24 bg-white border-b border-neutral-200">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 space-y-8 sm:space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2.5 sm:space-y-3 max-w-2xl">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-emerald-700">
                04 / Transaction Workflow
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                Every step of a transaction between buyer and seller.
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                From product discovery to verified payout release, every order follows a transparent, auditable lifecycle designed to protect both sides.
              </p>
            </div>
            <Link
              href="/safety"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-950 hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300 hover:decoration-emerald-700 shrink-0 self-start md:self-auto"
            >
              <span>Read Escrow &amp; Dispute Policy</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-neutral-200 border border-neutral-200">
            {[
              {
                stage: "Stage 01",
                actor: "Buyer → Seller",
                title: "Discovery & Direct Inquiry",
                body: "The buyer (student or non-student) filters listings by campus, category, and seller type, reviews store ratings, and taps Chat Vendor to confirm availability or specs directly on WhatsApp.",
              },
              {
                stage: "Stage 02",
                actor: "Buyer",
                title: "Checkout & Meetup Selection",
                body: "The buyer adds items to cart, selects a designated Safe Campus Meetup Point or agreed delivery address, and completes checkout via Flutterwave or submits an order request.",
              },
              {
                stage: "Stage 03",
                actor: "Ọjà Escrow",
                title: "Payment Verification & 6-Digit Code Issued",
                body: "Online payments are verified directly with Flutterwave and locked in Ọjà Escrow. Immediately upon payment, a private, one-time 6-digit Delivery Confirmation Code is sent exclusively to the buyer (via email and order tracking—never shown to the seller).",
              },
              {
                stage: "Stage 04",
                actor: "Seller → Buyer",
                title: "Order Preparation & Safe Handover",
                body: "The seller receives instant dashboard, email, and push alerts, packs the exact item listed, and meets the buyer in daylight at the designated Safe Campus Meetup Point (or dispatches agreed delivery).",
              },
              {
                stage: "Stage 05",
                actor: "Buyer → Seller",
                title: "Inspection, 6-Digit Code & 24h Dispute Window",
                body: "The buyer inspects the item in person first, then gives their 6-digit Delivery Confirmation Code to the seller to verify handover in the Vendor Dashboard. That marks delivery and activates a 24-hour dispute window for any hidden defects.",
              },
              {
                stage: "Stage 06",
                actor: "Ọjà → Seller",
                title: "Settlement, Payout Release & Review",
                body: "Once the 24-hour inspection window clears with no dispute (or the buyer confirms), Ọjà Escrow automatically releases funds to the seller's verified bank account and unlocks verified store reviews.",
              },
            ].map((item) => (
              <div
                key={item.stage}
                className="bg-white p-6 sm:p-7 flex flex-col justify-between gap-4 hover:bg-[#FAFAF8] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                      {item.stage}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-neutral-100 text-neutral-700 border border-neutral-200">
                      {item.actor}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-neutral-950 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* 6-Digit Delivery Confirmation Code Callout */}
          <div className="border border-neutral-200 bg-[#FAFAF8] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-800">
                How the 6-Digit Delivery Confirmation Code Protects You
              </p>
              <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                Every escrow-protected order generates a unique, single-use <strong>6-digit verification code</strong> sent only to the buyer&rsquo;s email and order page (with a Resend option if needed).{" "}
                <strong>Never share your 6-digit code before physically inspecting your item.</strong> Once you hand the code to the seller and they enter it on their dashboard, handover is cryptographically confirmed and the 24-hour dispute clock begins before seller payout is released.
              </p>
            </div>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-950 hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300 shrink-0 self-start md:self-center"
            >
              <span>View My Orders</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 7. WHY CHOOSE ỌJÀ (Asymmetric Split + Hairline Ledger)    */}
      {/* ========================================================= */}
      <section className="py-12 sm:py-16 lg:py-24 bg-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-start">
            {/* Left Sticky Thesis */}
            <div className="lg:col-span-5 space-y-5 sm:space-y-6">
              <div className="space-y-2.5 sm:space-y-3">
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                  05 / Why Choose Ọjà
                </p>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                  {cms.about_values_title}
                </h2>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  {cms.about_values_subtitle}
                </p>
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden border border-neutral-200 bg-neutral-100">
                <img
                  src={cms.about_values_image}
                  alt="University campus community"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Clean Hairline List */}
            <div className="lg:col-span-7 border-t border-neutral-200">
              {whyChooseBenefits.map((benefit, idx) => (
                <div
                  key={idx}
                  className="py-5 sm:py-6 border-b border-neutral-200 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
                >
                  <div className="sm:col-span-5 flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                    <h3 className="text-sm sm:text-base font-bold text-neutral-950">
                      {benefit.title}
                    </h3>
                  </div>
                  <p className="sm:col-span-7 text-xs sm:text-sm text-neutral-600 leading-relaxed pl-6 sm:pl-0">
                    {benefit.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 8. TRUST & SAFETY (Deep Charcoal Editorial Ledger)        */}
      {/* ========================================================= */}
      <section className="py-12 sm:py-16 lg:py-24 bg-[#0B0F0E] text-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 space-y-10 sm:space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-end">
            <div className="lg:col-span-8 space-y-2.5 sm:space-y-3">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-emerald-400 font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>06 / Trust &amp; Safety</span>
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                Trade confidently with campus-grade safeguards.
              </h2>
              <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl">
                Every layer of Ọjà—from vendor verification and escrow holding to our 24-hour dispute window and daylight campus pickup points—is designed to keep student commerce transparent and safe.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row flex-wrap lg:justify-end gap-2.5">
              <Link
                href="/safety"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                <span>Anti-Scam Guide</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/vendor-guidelines"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-white/20 hover:border-white/50 text-white text-xs font-semibold transition-colors"
              >
                <span>Seller Guidelines</span>
              </Link>
            </div>
          </div>

          {/* 5-Row Security Ledger */}
          <div className="border-t border-white/15">
            {trustMeasures.map((m) => (
              <div
                key={m.index}
                className="py-5 sm:py-6 border-b border-white/15 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-8 items-baseline"
              >
                <span className="md:col-span-1 text-xs font-bold tracking-wider text-emerald-400">
                  {m.index}
                </span>
                <h3 className="md:col-span-4 text-sm sm:text-base font-bold text-white">
                  {m.title}
                </h3>
                <p className="md:col-span-7 text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  {m.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Policy & Support Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 text-xs text-neutral-400">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <Link
                href="/terms"
                className="hover:text-white underline underline-offset-4 decoration-white/25 transition-colors"
              >
                Terms of Service
              </Link>
              <Link
                href="/privacy"
                className="hover:text-white underline underline-offset-4 decoration-white/25 transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                href="/safety"
                className="hover:text-white underline underline-offset-4 decoration-white/25 transition-colors"
              >
                Campus Safety Guide
              </Link>
              <Link
                href="/help"
                className="hover:text-white underline underline-offset-4 decoration-white/25 transition-colors"
              >
                Help &amp; Support Center
              </Link>
            </div>
            {cms.support_email && (
              <a
                href={`mailto:${cms.support_email}`}
                className="font-semibold text-emerald-400 hover:text-emerald-300 transition-colors break-all sm:break-normal"
              >
                {cms.support_email}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 9. COMMUNITY IMPACT & MEET THE FOUNDER                    */}
      {/* ========================================================= */}
      <section className="py-12 sm:py-16 lg:py-24 bg-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 space-y-14 sm:space-y-20">
          {/* Community Impact Pull-Quote Statement */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="lg:col-span-4 space-y-2">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                07 / Community Impact
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                {cms.about_impact_title}
              </h2>
            </div>

            <div className="lg:col-span-8 border-l-2 border-emerald-700 pl-5 sm:pl-8 space-y-4">
              <p className="text-sm sm:text-base lg:text-lg text-neutral-800 leading-[1.75] font-medium">
                {cms.about_impact_body}
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-semibold text-neutral-950">
                <Link
                  href="/vendors"
                  className="inline-flex items-center gap-1 underline underline-offset-4 decoration-neutral-300 hover:decoration-emerald-700 hover:text-emerald-800"
                >
                  <span>Meet verified student stores</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/ambassador"
                  className="inline-flex items-center gap-1 underline underline-offset-4 decoration-neutral-300 hover:decoration-emerald-700 hover:text-emerald-800"
                >
                  <span>Explore Campus Ambassador Hub</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Meet the Team / Founder (Toggleable via CMS) */}
          {showTeam && (
            <div className="pt-12 sm:pt-16 border-t border-neutral-200 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                  08 / Leadership &amp; Team
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                  {cms.about_team_title}
                </h2>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {cms.about_team_subtitle}
                </p>
              </div>

              <div className="lg:col-span-8 space-y-8">
                {/* Founder & Co-Founder Side-by-Side */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 items-start">
                  {/* Founder */}
                  <div className="flex items-start gap-4">
                    {cms.about_founder_photo ? (
                      <img
                        src={cms.about_founder_photo}
                        alt={cms.about_founder_name}
                        className="w-16 h-16 sm:w-20 sm:h-20 object-cover border border-neutral-200 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#0D1F18] text-white flex items-center justify-center text-base sm:text-lg font-extrabold tracking-wide shrink-0">
                        {founderInitials || "AE"}
                      </div>
                    )}

                    <div className="space-y-1.5 min-w-0">
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-neutral-950">
                          {cms.about_founder_name}
                        </h3>
                        <p className="text-[11px] text-emerald-700 font-bold uppercase tracking-[0.08em] mt-0.5">
                          {cms.about_founder_role}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                        {cms.about_founder_bio}
                      </p>
                    </div>
                  </div>

                  {/* Co-Founder */}
                  <div className="flex items-start gap-4 border-t sm:border-t-0 sm:border-l border-neutral-200 pt-6 sm:pt-0 sm:pl-6">
                    {cms.about_cofounder_photo ? (
                      <img
                        src={cms.about_cofounder_photo}
                        alt={cms.about_cofounder_name}
                        className="w-16 h-16 sm:w-20 sm:h-20 object-cover border border-neutral-200 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 bg-emerald-900 text-white flex items-center justify-center text-base sm:text-lg font-extrabold tracking-wide shrink-0">
                        {cms.about_cofounder_name
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase() || "DJ"}
                      </div>
                    )}

                    <div className="space-y-1.5 min-w-0">
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-neutral-950">
                          {cms.about_cofounder_name}
                        </h3>
                        <p className="text-[11px] text-emerald-700 font-bold uppercase tracking-[0.08em] mt-0.5">
                          {cms.about_cofounder_role}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                        {cms.about_cofounder_bio}
                      </p>
                    </div>
                  </div>
                </div>

                {/* QUAD Student Alumni Team & Campus Ambassadors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 pt-6 border-t border-neutral-200 items-start">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] bg-[#0D1F18] text-white">
                        QUAD
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-neutral-950">
                        {cms.about_alumni_team_name}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                      {cms.about_alumni_team_bio}
                    </p>
                  </div>

                  <div className="border-t sm:border-t-0 sm:border-l border-neutral-200 pt-6 sm:pt-0 sm:pl-6 space-y-2.5">
                    <h3 className="text-sm sm:text-base font-bold text-neutral-950">
                      Campus Leads &amp; Student Ambassadors
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                      Across partner Nigerian universities, student ambassadors and campus moderators verify local sellers, champion safe meetup points, and help campus businesses grow.
                    </p>
                    <Link
                      href="/ambassador"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300"
                    >
                      <span>Join as an ambassador</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 10. MINIMALIST CLOSING CTA BAND                           */}
      {/* ========================================================= */}
      <section className="bg-[#F6F6F3] border-t border-neutral-200 py-12 sm:py-16 lg:py-20">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-emerald-800 font-bold">
                Get Started
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                {cms.about_cta_title}
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {cms.about_cta_subtitle}
              </p>
            </div>

            <div className="space-y-4 w-full lg:w-auto shrink-0">
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-neutral-950 hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>Browse Products</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/auth/register?role=vendor"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>Start Selling Today</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-neutral-700">
                <Link
                  href="/ambassador"
                  className="inline-flex items-center gap-1 hover:text-neutral-950 underline underline-offset-4 decoration-neutral-300"
                >
                  <span>Become a Campus Ambassador</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                {showCommunity && (
                  <a
                    href={cms.community_whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-emerald-800 underline underline-offset-4 decoration-neutral-300"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 fill-[#25D366]" />
                    <span>Join the Community</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
