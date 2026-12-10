"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ChevronDown,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  ShoppingBag,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";

import {
  DEFAULT_HELP_FAQS,
  type HelpFaqCategory,
  type HelpFaqItem,
} from "@/lib/cms";

type FaqCategory = "all" | HelpFaqCategory;

const FAQ_CATEGORIES: Array<{ id: FaqCategory; label: string }> = [
  { id: "all", label: "All Topics" },
  { id: "buying", label: "Buying & Orders" },
  { id: "escrow", label: "Escrow & Disputes" },
  { id: "selling", label: "Selling & Storefronts" },
  { id: "safety", label: "Safety & Accounts" },
  { id: "ambassadors", label: "Ambassadors" },
];

const TOPIC_CARDS: Array<{
  index: string;
  category: Exclude<FaqCategory, "all">;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}> = [
  {
    index: "01",
    category: "buying",
    icon: ShoppingBag,
    title: "Buying & Orders",
    desc: "Filtering by campus, chatting vendors on WhatsApp, placing orders, and live order tracking.",
  },
  {
    index: "02",
    category: "escrow",
    icon: ShieldCheck,
    title: "Escrow & 24h Disputes",
    desc: "How escrow holds payments safely, delivery confirmation, 24-hour dispute window, and refunds.",
  },
  {
    index: "03",
    category: "selling",
    icon: Store,
    title: "Selling & Storefronts",
    desc: "Vendor verification, 4 storefront templates, listing products, founding coupons, and bank payouts.",
  },
  {
    index: "04",
    category: "safety",
    icon: Users,
    title: "Safety, Accounts & Ambassadors",
    desc: "Daylight campus meetup hubs, reporting suspicious listings, password resets, and referral bounties.",
  },
];

export function HelpCenterClient({
  supportEmail,
  faqs = DEFAULT_HELP_FAQS,
  responseTime = "2–4 hours for escrow/order disputes; within 24 hours for general enquiries.",
  showTicketForm = true,
}: {
  supportEmail: string;
  faqs?: HelpFaqItem[];
  responseTime?: string;
  showTicketForm?: boolean;
}) {
  const faqList = faqs.length > 0 ? faqs : DEFAULT_HELP_FAQS;
  const [query, setQuery] = React.useState("");
  const [activeCategory, setActiveCategory] =
    React.useState<FaqCategory>("all");
  const [openId, setOpenId] = React.useState<string | null>(
    faqList[0]?.id ?? null
  );

  // Support ticket form state
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("Buyer");
  const [topic, setTopic] = React.useState("Order or Escrow Issue");
  const [orderNumber, setOrderNumber] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [ticketRef, setTicketRef] = React.useState<string | null>(null);

  const faqSectionRef = React.useRef<HTMLDivElement | null>(null);

  const filteredFaqs = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqList.filter((item) => {
      const matchesCat =
        activeCategory === "all" || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory, faqList]);

  const handleTopicJump = (cat: Exclude<FaqCategory, "all">) => {
    setActiveCategory(cat);
    const firstInCat = faqList.find((i) => i.category === cat);
    if (firstInCat) setOpenId(firstInCat.id);
    faqSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setTicketRef(null);

    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          role,
          topic,
          orderNumber,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not submit your request.");
      }
      setTicketRef(data.ticketRef || "RECEIVED");
      setMessage("");
      setOrderNumber("");
    } catch (err: any) {
      setSubmitError(err?.message || "Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* ========================================================= */}
      {/* 1. LIVE SEARCH BAR + TOPIC DIRECTORY                      */}
      {/* ========================================================= */}
      <section className="border-b border-neutral-200 bg-[#FAFAF8] py-10 sm:py-14">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          {/* Search Input */}
          <div className="max-w-2xl">
            <label
              htmlFor="help-search"
              className="text-[11px] uppercase tracking-[0.14em] font-bold text-neutral-500 block mb-2.5"
            >
              Search Help Articles
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="help-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (activeCategory !== "all") setActiveCategory("all");
                }}
                placeholder="Search escrow, 24-hour dispute, WhatsApp, payouts, verification..."
                className="w-full pl-11 pr-4 py-3.5 bg-white border border-neutral-300 focus:border-neutral-950 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* 4-Cell Swiss Hairline Topic Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 border border-neutral-200">
            {TOPIC_CARDS.map((card) => {
              const Icon = card.icon;
              const isSelected = activeCategory === card.category;
              return (
                <button
                  key={card.index}
                  type="button"
                  onClick={() => handleTopicJump(card.category)}
                  className={`text-left p-6 sm:p-7 flex flex-col justify-between gap-5 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#0D1F18] text-white"
                      : "bg-white hover:bg-neutral-50 text-neutral-950"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold tracking-wider ${
                        isSelected ? "text-emerald-300" : "text-neutral-400"
                      }`}
                    >
                      {card.index}
                    </span>
                    <Icon
                      className={`w-5 h-5 stroke-[1.6] ${
                        isSelected ? "text-emerald-300" : "text-neutral-900"
                      }`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base font-bold tracking-tight">
                      {card.title}
                    </h2>
                    <p
                      className={`text-xs leading-relaxed ${
                        isSelected ? "text-neutral-300" : "text-neutral-600"
                      }`}
                    >
                      {card.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. SEARCHABLE FAQ ACCORDION                               */}
      {/* ========================================================= */}
      <section ref={faqSectionRef} className="py-12 sm:py-16 lg:py-24 bg-white">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-start">
            {/* Left Sticky Heading & Category Filter */}
            <div className="lg:col-span-4 space-y-5 sm:space-y-6">
              <div className="space-y-2.5">
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] font-bold text-neutral-400">
                  01 / Frequently Asked Questions
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                  Clear answers on how Ọjà works.
                </h2>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  Filter by topic or search above. Need help with a specific order? Use the support desk form below.
                </p>
              </div>

              <div className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
                {FAQ_CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`text-left px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? "bg-neutral-950 text-white border-neutral-950"
                          : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 hover:text-neutral-950"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Accordion Ledger */}
            <div className="lg:col-span-8 border-t border-neutral-200">
              {filteredFaqs.length === 0 ? (
                <div className="py-12 border-b border-neutral-200 space-y-3">
                  <p className="text-sm font-bold text-neutral-950">
                    No matching help articles for &ldquo;{query}&rdquo;.
                  </p>
                  <p className="text-xs text-neutral-600">
                    Try a shorter keyword or send your question directly to our support team below.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setActiveCategory("all");
                    }}
                    className="text-xs font-semibold text-emerald-700 underline underline-offset-4 cursor-pointer"
                  >
                    Clear search filter
                  </button>
                </div>
              ) : (
                filteredFaqs.map((faq) => {
                  const isOpen = openId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className="border-b border-neutral-200"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : faq.id)}
                        aria-expanded={isOpen}
                        className="w-full py-5 sm:py-6 flex items-center justify-between gap-4 text-left group cursor-pointer"
                      >
                        <span className="text-sm sm:text-base font-bold text-neutral-950 group-hover:text-emerald-800 transition-colors">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-neutral-950" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="pb-6 pr-6 space-y-3">
                          <p className="text-xs sm:text-sm text-neutral-600 leading-[1.75]">
                            {faq.answer}
                          </p>
                          {faq.actionHref && faq.actionLabel && (
                            <Link
                              href={faq.actionHref}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 hover:text-emerald-700 underline underline-offset-4 decoration-neutral-300"
                            >
                              <span>{faq.actionLabel}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. DIRECT SUPPORT TICKET FORM                             */}
      {/* ========================================================= */}
      {showTicketForm && (
      <section
        id="contact-support"
        className="py-12 sm:py-16 lg:py-24 bg-[#F6F6F3] border-t border-neutral-200"
      >
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-emerald-800 font-bold">
                02 / Contact Support Desk
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
                Still need help? Send us a direct message.
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Submit your question, report an issue, or follow up on an order or vendor verification. Every request gets a reference ID and routes straight to our campus support desk.
              </p>

              <div className="pt-4 border-t border-neutral-200 space-y-2 text-xs text-neutral-600">
                <p>
                  <span className="font-semibold text-neutral-900">
                    Direct Email:
                  </span>{" "}
                  <a
                    href={`mailto:${supportEmail}`}
                    className="underline underline-offset-4 hover:text-emerald-800"
                  >
                    {supportEmail}
                  </a>
                </p>
                <p>
                  <span className="font-semibold text-neutral-900">
                    Typical Response Time:
                  </span>{" "}
                  {responseTime}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-neutral-200 p-6 sm:p-8">
              {ticketRef ? (
                <div className="py-8 space-y-4">
                  <div className="w-10 h-10 bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs uppercase tracking-[0.12em] text-emerald-700 font-bold">
                      Ticket Reference: {ticketRef}
                    </p>
                    <h3 className="text-xl font-extrabold text-neutral-950">
                      Support request received.
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">
                      Thank you, {name}. Our support team has logged your request and will reply to <strong>{email}</strong> shortly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTicketRef(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-neutral-300 hover:border-neutral-950 text-xs font-semibold text-neutral-950 transition-colors cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitTicket} className="space-y-4">
                  {submitError && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-neutral-800 block mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Chinedu Okafor"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 text-xs sm:text-sm text-neutral-950 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-neutral-800 block mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@university.edu.ng"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 text-xs sm:text-sm text-neutral-950 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-neutral-800 block mb-1.5">
                        I am a
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 text-xs sm:text-sm text-neutral-950 focus:outline-none"
                      >
                        <option value="Buyer">Student Buyer</option>
                        <option value="Vendor">Student Vendor</option>
                        <option value="Ambassador">Campus Ambassador</option>
                        <option value="Other">Visitor / Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-neutral-800 block mb-1.5">
                        Topic
                      </label>
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 text-xs sm:text-sm text-neutral-950 focus:outline-none"
                      >
                        <option value="Order or Escrow Issue">
                          Order or Escrow Issue
                        </option>
                        <option value="Dispute Assistance">
                          24h Dispute Assistance
                        </option>
                        <option value="Vendor Verification & Store">
                          Vendor Verification &amp; Store
                        </option>
                        <option value="Payout or Wallet Question">
                          Payout or Wallet Question
                        </option>
                        <option value="Report Scam or Listing">
                          Report Scam or Listing
                        </option>
                        <option value="Account or Technical Issue">
                          Account or Technical Issue
                        </option>
                        <option value="General Enquiry">General Enquiry</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-neutral-800 block mb-1.5">
                        Order # (Optional)
                      </label>
                      <input
                        type="text"
                        value={orderNumber}
                        onChange={(e) => setOrderNumber(e.target.value)}
                        placeholder="e.g. OJA-1042"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 text-xs sm:text-sm text-neutral-950 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-neutral-800 block mb-1.5">
                      How can we help? *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Include relevant details such as campus, vendor store name, or issue description..."
                      className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 focus:border-neutral-950 text-xs sm:text-sm text-neutral-950 focus:outline-none leading-relaxed"
                    />
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[11px] text-neutral-500">
                      Protected by our{" "}
                      <Link
                        href="/privacy"
                        className="underline hover:text-neutral-900"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-neutral-950 hover:bg-neutral-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer w-full sm:w-auto"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Submit Support Request</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
      )}
    </>
  );
}
