"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type RoleTab = "buyers" | "vendors" | "ambassadors";

interface StepItem {
  number: string;
  title: string;
  description: string;
  linkLabel?: string;
  linkHref?: string;
}

const ROLE_DATA: Record<
  RoleTab,
  {
    label: string;
    summary: string;
    ctaLabel: string;
    ctaHref: string;
    steps: StepItem[];
  }
> = {
  buyers: {
    label: "For Student Buyers",
    summary:
      "Find verified items on your campus, speak directly with student sellers, and trade with escrow protection.",
    ctaLabel: "Explore Marketplace",
    ctaHref: "/shop",
    steps: [
      {
        number: "01",
        title: "Filter by Your Campus",
        description:
          "Browse the catalog by university, category, item condition, or price range to see listings right around your hostels and faculties.",
        linkLabel: "Browse campuses",
        linkHref: "/campuses",
      },
      {
        number: "02",
        title: "Inspect & Chat on WhatsApp",
        description:
          "Review photos, ratings, and seller verification details. Tap Chat Vendor to open WhatsApp with the item details pre-filled.",
        linkLabel: "View verified stores",
        linkHref: "/vendors",
      },
      {
        number: "03",
        title: "Checkout Safely",
        description:
          "Place your order using protected Escrow checkout or arrange a transparent daylight handover at a designated campus pickup point.",
        linkLabel: "Read safety guide",
        linkHref: "/safety",
      },
      {
        number: "04",
        title: "Confirm Within 24 Hours",
        description:
          "Track your order live, inspect the product upon delivery, and confirm receipt—backed by a 24-hour dispute window before payout release.",
        linkLabel: "Track orders",
        linkHref: "/orders",
      },
    ],
  },
  vendors: {
    label: "For Student Vendors",
    summary:
      "Turn your thrift brand, textbooks, tech accessories, or campus services into a verified digital storefront in minutes.",
    ctaLabel: "Open a Student Store",
    ctaHref: "/auth/register?role=vendor",
    steps: [
      {
        number: "01",
        title: "Register & Verify",
        description:
          "Create your vendor account with your university, active WhatsApp line, and student or business verification credentials.",
        linkLabel: "Register as vendor",
        linkHref: "/auth/register?role=vendor",
      },
      {
        number: "02",
        title: "Customize Your Storefront",
        description:
          "Pick from 4 storefront layouts (Grid, List, Showcase, Lookbook), upload your logo and banner, and set your brand color.",
        linkLabel: "Storefront studio",
        linkHref: "/dashboard/customize",
      },
      {
        number: "03",
        title: "List & Promote Drops",
        description:
          "Publish products with clear photos, variants, and stock counts—or launch timed flash promotions directly from your dashboard.",
        linkLabel: "Go to dashboard",
        linkHref: "/dashboard",
      },
      {
        number: "04",
        title: "Fulfill & Withdraw",
        description:
          "Receive instant WhatsApp inquiries and orders, hand over at safe campus hubs, and get payouts to your verified bank account.",
        linkLabel: "Seller guidelines",
        linkHref: "/vendor-guidelines",
      },
    ],
  },
  ambassadors: {
    label: "For Campus Ambassadors",
    summary:
      "Represent Ọjà in your hostel and faculty, onboard student buyers and sellers, and earn direct cash bounties.",
    ctaLabel: "Join Ambassador Hub",
    ctaHref: "/ambassador",
    steps: [
      {
        number: "01",
        title: "Activate Your Code",
        description:
          "Sign into the Campus Ambassador Hub to generate your unique campus referral code and tracking link immediately.",
        linkLabel: "Open Ambassador Hub",
        linkHref: "/ambassador",
      },
      {
        number: "02",
        title: "Share Custom QR Flyers",
        description:
          "Download ready-made QR posters for hostel notice boards, faculty WhatsApp groups, and departmental channels.",
      },
      {
        number: "03",
        title: "Onboard Peers & Vendors",
        description:
          "Help fellow students discover safe campus deals and guide student entrepreneurs through setting up their storefronts.",
      },
      {
        number: "04",
        title: "Track & Cash Out",
        description:
          "Monitor clicks, qualified vendor signups, and real-time earnings—and request payouts directly to your bank account.",
      },
    ],
  },
};

export function AboutHowItWorksTabs() {
  const [activeTab, setActiveTab] = React.useState<RoleTab>("buyers");
  const current = ROLE_DATA[activeTab];

  return (
    <div className="space-y-8 sm:space-y-10 font-sans">
      {/* Tab Controls + Contextual Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 border-b border-neutral-200 pb-5 sm:pb-6">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {(Object.keys(ROLE_DATA) as RoleTab[]).map((key) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold tracking-tight whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
                  isActive
                    ? "bg-neutral-950 text-white border-neutral-950"
                    : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 hover:text-neutral-950"
                }`}
              >
                {ROLE_DATA[key].label}
              </button>
            );
          })}
        </div>

        <p className="text-xs sm:text-sm text-neutral-600 max-w-md leading-relaxed">
          {current.summary}
        </p>
      </div>

      {/* 4-Step Architectural Horizontal Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 border border-neutral-200">
        {current.steps.map((step) => (
          <div
            key={step.number}
            className="bg-white p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-5 sm:gap-6"
          >
            <div className="space-y-3 sm:space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                Step {step.number}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-neutral-950 tracking-tight leading-snug">
                {step.title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {step.description}
              </p>
            </div>

            {step.linkHref && step.linkLabel ? (
              <Link
                href={step.linkHref}
                className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 hover:text-emerald-700 transition-colors group"
              >
                <span className="underline underline-offset-4 decoration-neutral-300 group-hover:decoration-emerald-600">
                  {step.linkLabel}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-emerald-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            ) : (
              <span className="text-[11px] font-medium text-neutral-400">
                Included in Ambassador Hub
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Focused Single Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <span className="text-xs text-neutral-500">
          Switch tabs above to explore buyer, vendor, and ambassador flows.
        </span>
        <Link
          href={current.ctaHref}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors w-full sm:w-auto"
        >
          <span>{current.ctaLabel}</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
