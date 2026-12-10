import Link from "next/link";
import type { Metadata } from "next";
import {
  ShoppingCart,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Sparkles,
  Target,
  Compass,
  CheckCircle2,
  MapPin,
  Store,
  Search,
  Lock,
  Users,
  Award,
  ArrowRight,
  Flag,
  FileCheck2,
  KeyRound,
  HeartHandshake,
  GraduationCap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrustBar } from "@/components/marketplace/TrustBar";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { CmsMarkdownRenderer } from "@/components/cms/CmsMarkdownRenderer";
import {
  getCachedCmsPageBySlug,
  getCachedSiteCms,
  getCachedSiteLiveStats,
} from "@/lib/db/queries";
import { isCmsFlagEnabled, parseTrustPillars } from "@/lib/cms";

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

  const trustPillars = parseTrustPillars(cms.trust_pillars_json);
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
      icon: ShoppingBag,
      tone: "bg-emerald-50 text-emerald-600 border-emerald-100",
      title: "Student-to-Student Marketplace",
      desc: "Buy and sell textbooks, laptops, smartphones, thrift fashion, hostel essentials, and everyday student services right inside your university.",
    },
    {
      icon: Store,
      tone: "bg-blue-50 text-blue-600 border-blue-100",
      title: "Verified Campus Storefronts",
      desc: "Student entrepreneurs get their own customizable store link with 4 layout templates (Grid, List, Showcase, Lookbook) and brand colors.",
    },
    {
      icon: Search,
      tone: "bg-purple-50 text-purple-600 border-purple-100",
      title: "Smart Campus Discovery",
      desc: "Filter products by university, category, item condition, and price range—or browse live Trending Campus Drops updated from real student interest.",
    },
    {
      icon: WhatsAppIcon,
      tone: "bg-emerald-50 text-[#1ea851] border-emerald-100",
      title: "Direct WhatsApp Communication",
      desc: "Connect directly with verified vendors on WhatsApp in one tap—with the item title, price, and link pre-filled for fast negotiation.",
    },
    {
      icon: Lock,
      tone: "bg-amber-50 text-amber-600 border-amber-100",
      title: "Escrow & 24-Hour Dispute Window",
      desc: "Pay confidently with escrow holding funds until delivery confirmation, backed by a structured 24-hour inspection and dispute window.",
    },
    {
      icon: Award,
      tone: "bg-rose-50 text-rose-600 border-rose-100",
      title: "Campus Ambassador Opportunities",
      desc: "Students can join the Ambassador Hub, share custom QR flyers around hostels and faculties, and earn direct cash bounties on referrals.",
    },
  ];

  const whyChooseBenefits = [
    {
      title: "Campus-Focused Marketplace",
      desc: "Built around Nigerian university campuses so buyers and sellers are within walking distance.",
    },
    {
      title: "Built for Nigerian Students",
      desc: "Naira pricing, student-friendly deals, and campus pickup hubs tailored to hostel and faculty life.",
    },
    {
      title: "Affordable Products & Services",
      desc: "Skip interstate shipping markups and discover fair peer-to-peer deals and clearance drops.",
    },
    {
      title: "Supports Student Entrepreneurs",
      desc: "Gives student creatives, thrifters, and tech vendors a real online storefront and wallet dashboard.",
    },
    {
      title: "Fast, Easy-to-Use Platform",
      desc: "Browse by campus, save wishlists, track orders live, and chat vendors on WhatsApp in seconds.",
    },
    {
      title: "Trusted & Moderated Community",
      desc: "Student ID reviews, verified buyer ratings, and active admin moderation protect every transaction.",
    },
  ];

  const trustMeasures = [
    {
      icon: FileCheck2,
      title: "Verified Seller Process",
      desc: "New vendors submit campus details and student or business verification documents for admin review before going live.",
    },
    {
      icon: ShieldCheck,
      title: "Escrow & 24h Dispute Protection",
      desc: "Online escrow payments stay safeguarded until delivery confirmation, with a 24-hour window to inspect goods or raise a dispute.",
    },
    {
      icon: MapPin,
      title: "Safe Campus Meetup Points",
      desc: "Every campus has recommended daylight pickup spots (Library quad, SUB, faculty foyers) for stress-free, transparent handovers.",
    },
    {
      icon: Flag,
      title: "Moderation, Reviews & Reporting",
      desc: "Only verified buyers can leave product reviews, and suspicious listings or accounts can be reported directly to campus admins.",
    },
    {
      icon: KeyRound,
      title: "Privacy & Security Commitment",
      desc: "Account passwords are encrypted with bcrypt, and we never sell student contact details or share personal data with unauthorized third parties.",
    },
  ];

  const founderInitials = (cms.about_founder_name || "Ọjà")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="min-h-screen bg-white">
      {/* ========================================================= */}
      {/* 1. HERO SECTION                                           */}
      {/* ========================================================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white pt-12 pb-14 sm:pt-16 sm:pb-16 px-4 border-b border-neutral-100">
        <div className="absolute -top-24 right-0 w-96 h-96 bg-emerald-200/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-0 w-80 h-80 bg-teal-100/40 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto max-w-4xl text-center space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200/80 text-xs font-extrabold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>{cms.about_hero_badge}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-neutral-950 tracking-tight leading-[1.12]">
            {cms.about_hero_title}
          </h1>

          <p className="text-sm sm:text-lg text-neutral-600 leading-relaxed max-w-2xl mx-auto">
            {cms.about_hero_subtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/shop">
              <Button
                size="lg"
                className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 text-xs sm:text-sm shadow-md shadow-emerald-600/20 gap-1.5"
              >
                <span>Browse Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/auth/register?role=vendor">
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-neutral-300 hover:border-emerald-600 text-neutral-900 hover:text-emerald-800 bg-white font-bold px-6 text-xs sm:text-sm"
              >
                Start Selling on Campus
              </Button>
            </Link>
            <Link href="/campuses">
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-neutral-200 hover:border-neutral-400 text-neutral-700 bg-neutral-50 font-semibold px-5 text-xs sm:text-sm"
              >
                Find Your Campus
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. LIVE PLATFORM STATISTICS / ACHIEVEMENTS                */}
      {/* ========================================================= */}
      <div className="container mx-auto px-4 -mt-6 relative z-20">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 p-6 sm:p-8 rounded-3xl bg-neutral-900 text-white shadow-xl border border-neutral-800">
          {stats.map((s, i) => (
            <div
              key={i}
              className={`text-center space-y-1 ${
                i === stats.length - 1 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <p className="text-2xl sm:text-3xl md:text-4xl font-black text-emerald-400 tracking-tight">
                {s.value}
              </p>
              <p className="text-[11px] sm:text-xs text-neutral-300 font-medium">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. OUR STORY                                              */}
      {/* ========================================================= */}
      <section className="py-16 container mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center max-w-6xl mx-auto">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <GraduationCap className="w-4 h-4" />
              <span>Our Story</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-neutral-950 tracking-tight leading-tight">
              {cms.about_story_title}
            </h2>
            <div className="space-y-3.5 text-sm sm:text-base text-neutral-600 leading-relaxed">
              {storyParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>

          {/* Before vs With Ọjà visual card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-neutral-50 border border-neutral-200/80 p-6 sm:p-7 space-y-5 shadow-xs">
              <div className="space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600">
                  The Old Way on Campus
                </p>
                <ul className="space-y-2 text-xs sm:text-sm text-neutral-600">
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold mt-0.5">&times;</span>
                    <span>Scrolling endless WhatsApp statuses hoping to find a seller</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold mt-0.5">&times;</span>
                    <span>Paying upfront to unverified strangers with zero protection</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold mt-0.5">&times;</span>
                    <span>Expensive off-campus dispatch fees for items sold two hostels away</span>
                  </li>
                </ul>
              </div>

              <div className="border-t border-neutral-200 pt-5 space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  The Ọjà Campus Market Square Way
                </p>
                <ul className="space-y-2 text-xs sm:text-sm text-neutral-800 font-medium">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Searchable catalog filtered by your university, category &amp; budget</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Admin-verified student stores, escrow protection &amp; 24h dispute window</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Direct WhatsApp chat &amp; safe daylight campus pickup hubs</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Extended CMS Editorial Story (if customized in /admin/cms/pages -> "about") */}
      {cmsPage?.content && (
        <section className="pb-12 container mx-auto px-4">
          <div className="max-w-4xl mx-auto p-6 sm:p-10 rounded-3xl bg-neutral-50 border border-neutral-200/80 shadow-xs space-y-4">
            <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight">
              {cmsPage.title}
            </h2>
            <CmsMarkdownRenderer content={cmsPage.content} />
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 4. OUR MISSION & VISION FOR THE FUTURE                    */}
      {/* ========================================================= */}
      <section className="py-12 bg-neutral-50/70 border-y border-neutral-100">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Mission */}
            <div className="p-7 sm:p-9 rounded-3xl bg-white border border-emerald-200/70 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                <Target className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Purpose &amp; Today
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-neutral-950">
                  {cms.about_mission_title}
                </h2>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  {cms.about_mission_body}
                </p>
              </div>
            </div>

            {/* Future Vision */}
            <div className="p-7 sm:p-9 rounded-3xl bg-gradient-to-br from-neutral-900 via-neutral-900 to-emerald-950 text-white border border-neutral-800 shadow-lg space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 flex items-center justify-center">
                <Compass className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
                  Where We&apos;re Headed
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {cms.about_vision_title}
                </h2>
                <p className="text-sm text-neutral-300 leading-relaxed">
                  {cms.about_vision_body}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 5. WHAT WE OFFER (6 Visual Platform Cards)                */}
      {/* ========================================================= */}
      <section className="py-16 container mx-auto px-4 max-w-6xl">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            What We Offer
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-neutral-950 tracking-tight">
            Everything Students Need to Buy, Sell &amp; Earn on Campus
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Every feature on Ọjà is purposefully built around how university students actually discover products, talk to sellers, and complete safe campus handovers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {offerings.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-6 sm:p-7 rounded-3xl bg-white border border-neutral-200/80 hover:border-emerald-300 hover:shadow-md transition-all space-y-3.5"
              >
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${item.tone}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-base sm:text-lg text-neutral-950">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 6. HOW TO NAVIGATE & USE ỌJÀ (BUYERS, VENDORS, AMBASSADORS) */}
      {/* ========================================================= */}
      <section className="py-16 bg-gradient-to-b from-emerald-50/40 via-neutral-50/70 to-white border-y border-neutral-100">
        <div className="container mx-auto px-4 max-w-6xl space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              How Ọjà Works
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-neutral-950 tracking-tight">
              How to Navigate the Platform
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500">
              Whether you are shopping for a deal, running a student store, or referring peers as an ambassador, here is your quick roadmap.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Buyer Journey */}
            <div className="rounded-3xl bg-white border border-neutral-200/80 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold">
                    For Student Buyers
                  </span>
                  <ShoppingCart className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="text-lg font-extrabold text-neutral-950">
                  Shop Safely in 4 Simple Steps
                </h3>
                <ol className="space-y-3 text-xs sm:text-sm text-neutral-600">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Explore{" "}
                      <Link href="/shop" className="text-emerald-700 font-semibold hover:underline">
                        Shop
                      </Link>{" "}
                      or select your university on{" "}
                      <Link href="/campuses" className="text-emerald-700 font-semibold hover:underline">
                        Campuses
                      </Link>{" "}
                      to filter items near your hostel.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Check seller ratings, item condition, and tap <strong>Chat Vendor on WhatsApp</strong> to ask questions or agree on a pickup spot.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Add to bag and place your order with Escrow protection or safe campus meetup handover.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </span>
                    <span>
                      Track status in{" "}
                      <Link href="/orders" className="text-emerald-700 font-semibold hover:underline">
                        My Orders
                      </Link>
                      , inspect your item on delivery, confirm receipt (or use the 24h dispute window), and leave a review.
                    </span>
                  </li>
                </ol>
              </div>
              <Link href="/shop" className="block">
                <Button className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 gap-1.5">
                  <span>Start Browsing Products</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>

            {/* Vendor Journey */}
            <div className="rounded-3xl bg-white border border-neutral-200/80 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-extrabold">
                    For Student Vendors
                  </span>
                  <Store className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="text-lg font-extrabold text-neutral-950">
                  Launch Your Campus Store
                </h3>
                <ol className="space-y-3 text-xs sm:text-sm text-neutral-600">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Sign up on{" "}
                      <Link href="/auth/register?role=vendor" className="text-blue-700 font-semibold hover:underline">
                        Vendor Registration
                      </Link>{" "}
                      with your campus, WhatsApp number, and student verification details.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Customize your storefront banner, logo, brand color, and template from your{" "}
                      <Link href="/dashboard/customize" className="text-blue-700 font-semibold hover:underline">
                        Storefront Studio
                      </Link>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      List products with clear photos, variants, and optional flash sale promotions in{" "}
                      <Link href="/dashboard" className="text-blue-700 font-semibold hover:underline">
                        Vendor Dashboard
                      </Link>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </span>
                    <span>
                      Receive direct WhatsApp inquiries &amp; orders, deliver at campus pickup hubs, and receive payouts to your verified bank account.
                    </span>
                  </li>
                </ol>
              </div>
              <Link href="/auth/register?role=vendor" className="block">
                <Button className="w-full rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs h-10 gap-1.5">
                  <span>Open Your Storefront</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>

            {/* Ambassador Journey */}
            <div className="rounded-3xl bg-white border border-neutral-200/80 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">
                    For Campus Ambassadors
                  </span>
                  <Award className="w-5 h-5 text-amber-600" />
                </div>
                <h3 className="text-lg font-extrabold text-neutral-950">
                  Represent Ọjà &amp; Earn Bounties
                </h3>
                <ol className="space-y-3 text-xs sm:text-sm text-neutral-600">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Activate your profile inside the{" "}
                      <Link href="/ambassador" className="text-amber-700 font-semibold hover:underline">
                        Campus Ambassador Hub
                      </Link>{" "}
                      and get your personal referral code.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Download your ready-to-share QR code &amp; poster for hostel WhatsApp groups and faculty notice boards.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Help student vendors and buyers onboard safely on your campus.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </span>
                    <span>
                      Track clicks, verified signups, and cash earnings live—and request direct bank payouts.
                    </span>
                  </li>
                </ol>
              </div>
              <Link href="/ambassador" className="block">
                <Button
                  variant="outline"
                  className="w-full rounded-xl border-amber-300 hover:bg-amber-50 text-amber-900 font-bold text-xs h-10 gap-1.5"
                >
                  <span>Join Ambassador Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 7. WHY STUDENTS LOVE ỌJÀ + TRUST BAR                      */}
      {/* ========================================================= */}
      <section className="py-16 container mx-auto px-4 max-w-6xl space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Why Choose Ọjà
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-neutral-950 tracking-tight">
            {cms.about_values_title}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            {cms.about_values_subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {whyChooseBenefits.map((benefit, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200/70 flex items-start gap-3.5"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-sm text-neutral-950">
                  {benefit.title}
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {benefit.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <TrustBar pillars={trustPillars} />
        </div>
      </section>

      {/* ========================================================= */}
      {/* 8. TRUST & SAFETY ARCHITECTURE                            */}
      {/* ========================================================= */}
      <section className="py-16 bg-neutral-950 text-white">
        <div className="container mx-auto px-4 max-w-6xl space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Trust &amp; Safety</span>
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
                Trade Confidently With Campus-Grade Safeguards
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                We are committed to creating a safe marketplace where students can trade without fear of scams. Every layer of Ọjà—from vendor onboarding to escrow delivery confirmation—is designed to protect buyers and honest sellers.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/safety"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
              >
                Read Safety Guide &rarr;
              </Link>
              <Link
                href="/vendor-guidelines"
                className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-xs font-semibold transition-colors"
              >
                Seller Code of Conduct
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {trustMeasures.map((m, idx) => {
              const Icon = m.icon;
              return (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm sm:text-base text-white">
                    {m.title}
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {m.desc}
                  </p>
                </div>
              );
            })}

            {/* Policy & Legal Quick Links Card */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-950/70 to-neutral-900 border border-emerald-800/50 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h3 className="font-bold text-sm sm:text-base text-white">
                  Transparent Policies &amp; Support
                </h3>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Review our full legal terms, data privacy commitments, or reach out directly whenever you need help with an order or listing.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <Link
                  href="/terms"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
                >
                  Terms of Service
                </Link>
                <Link
                  href="/privacy"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
                >
                  Privacy Policy
                </Link>
                {cms.support_email && (
                  <a
                    href={`mailto:${cms.support_email}`}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-semibold transition-colors"
                  >
                    {cms.support_email}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 9. COMMUNITY IMPACT & JOIN THE ỌJÀ FAMILY                 */}
      {/* ========================================================= */}
      <section className="py-16 container mx-auto px-4 max-w-6xl space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <HeartHandshake className="w-4 h-4" />
              <span>Community Impact</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-neutral-950 tracking-tight leading-tight">
              {cms.about_impact_title}
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              {cms.about_impact_body}
            </p>
          </div>

          <div className="lg:col-span-6">
            {showCommunity ? (
              <div className="p-7 sm:p-9 rounded-3xl bg-gradient-to-br from-emerald-950 via-neutral-900 to-emerald-900 border border-emerald-800/50 text-white shadow-xl relative overflow-hidden space-y-5">
                <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 space-y-2.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                    <WhatsAppIcon className="w-3.5 h-3.5 fill-[#25D366]" />
                    <span>{cms.community_badge}</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {cms.community_title}
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {cms.community_description}
                  </p>
                </div>

                <a
                  href={cms.community_whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-10 w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-sm shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <WhatsAppIcon className="w-5 h-5 fill-current" />
                  <span>{cms.community_cta_label}</span>
                </a>
              </div>
            ) : (
              <div className="p-7 rounded-3xl bg-emerald-50 border border-emerald-100 space-y-3">
                <Users className="w-8 h-8 text-emerald-600" />
                <h3 className="text-xl font-black text-neutral-950">
                  Empowering Campus Entrepreneurs
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  From hostel fashion brands to peer tech repair and textbook reselling, Ọjà helps Nigerian students turn talent and hustle into sustainable campus income.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 10. MEET THE TEAM / FOUNDER (CMS-Managed & Toggleable)    */}
      {/* ========================================================= */}
      {showTeam && (
        <section className="py-16 bg-neutral-50/70 border-t border-neutral-100">
          <div className="container mx-auto px-4 max-w-5xl space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                Real People Behind the Platform
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-neutral-950 tracking-tight">
                {cms.about_team_title}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-500">
                {cms.about_team_subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
              {/* Founder Card */}
              <div className="md:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-6">
                {cms.about_founder_photo ? (
                  <img
                    src={cms.about_founder_photo}
                    alt={cms.about_founder_name}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-emerald-200 shadow-md shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center text-2xl sm:text-3xl font-black shadow-md shrink-0">
                    {founderInitials || "ỌJ"}
                  </div>
                )}

                <div className="space-y-2 text-center sm:text-left">
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-neutral-950">
                      {cms.about_founder_name}
                    </h3>
                    <p className="text-xs font-bold text-emerald-700">
                      {cms.about_founder_role}
                    </p>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                    {cms.about_founder_bio}
                  </p>
                </div>
              </div>

              {/* Campus Ambassadors & Moderation Team Card */}
              <div className="md:col-span-5 p-6 sm:p-8 rounded-3xl bg-white border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-black text-neutral-950">
                    Campus Leads &amp; Student Ambassadors
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                    Across partner universities, our student ambassadors and campus moderators verify local sellers, champion safe meetup points, and help new vendors grow.
                  </p>
                </div>
                <Link
                  href="/ambassador"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  <span>Become a Campus Ambassador</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 11. MULTI-ACTION CALL TO ACTION                           */}
      {/* ========================================================= */}
      <section className="py-16 container mx-auto px-4">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-tr from-emerald-600 via-emerald-600 to-teal-700 text-white text-center max-w-4xl mx-auto space-y-6 shadow-xl shadow-emerald-600/20 relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 space-y-4">
            <ShoppingCart className="w-11 h-11 mx-auto text-emerald-200" />
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              {cms.about_cta_title}
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mx-auto leading-relaxed">
              {cms.about_cta_subtitle}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href="/shop">
                <Button
                  size="lg"
                  className="rounded-full bg-white text-neutral-950 hover:bg-neutral-100 font-bold px-6 shadow-md text-xs sm:text-sm gap-1.5"
                >
                  <span>Browse Products</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/auth/register?role=vendor">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full bg-neutral-950/25 border-white/50 text-white hover:bg-white hover:text-emerald-900 font-bold px-6 text-xs sm:text-sm transition-colors"
                >
                  Start Selling Today
                </Button>
              </Link>
              <Link href="/ambassador">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full bg-transparent border-white/50 text-white hover:bg-white hover:text-emerald-900 font-bold px-6 text-xs sm:text-sm transition-colors"
                >
                  Become an Ambassador
                </Button>
              </Link>
              {showCommunity && (
                <a
                  href={cms.community_whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    size="lg"
                    className="rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold px-6 text-xs sm:text-sm gap-2 shadow-md"
                  >
                    <WhatsAppIcon className="w-4 h-4 fill-current" />
                    <span>Join the Community</span>
                  </Button>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
