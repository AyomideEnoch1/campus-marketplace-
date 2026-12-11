import { DEFAULT_SITE_LOGO_URL, resolveSiteLogoUrl } from "./branding";

/**
 * Centralized Content Management System (CMS) configuration, defaults,
 * types, and parsers for the entire ọjà marketplace.
 *
 * All values are stored in Prisma `SiteSetting` (key/value) and `Page` tables
 * with resilient fallbacks so the site never breaks if a key is unset.
 */

export interface ShopHeroSlide {
  id: string;
  title: string;
  subtitle: string;
  image: string;
}

export interface TrustPillar {
  title: string;
  desc: string;
}

export type HelpFaqCategory =
  | "buying"
  | "escrow"
  | "selling"
  | "safety"
  | "ambassadors";

export interface HelpFaqItem {
  id: string;
  category: HelpFaqCategory;
  question: string;
  answer: string;
  actionLabel?: string;
  actionHref?: string;
}

export interface FooterCustomPageLink {
  title: string;
  slug: string;
}

export interface SiteCmsConfig {
  // Branding & Global SEO
  site_logo_url: string;
  site_name: string;
  seo_meta_title: string;
  seo_meta_description: string;
  support_email: string;
  support_phone: string;

  // Announcement Bar (Top Ticker)
  announcement_enabled: string; // "true" | "false"
  announcement_bar: string;
  announcement_left_text: string;
  announcement_right_text: string;
  announcement_cta_label: string;
  announcement_cta_href: string;

  // Homepage Hero (Desktop & Mobile)
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta_text: string;
  hero_cta_href: string;
  hero_secondary_cta_text: string;
  hero_secondary_cta_href: string;

  // Homepage Section Visibility & Headings
  home_show_categories: string;
  home_categories_title: string;
  home_categories_subtitle: string;
  home_show_new_arrivals: string;
  home_new_arrivals_badge: string;
  home_new_arrivals_title: string;
  home_recommended_title: string;
  home_show_featured_vendors: string;
  home_featured_vendors_title: string;
  home_featured_vendors_subtitle: string;

  // Homepage Flash Sale Banner
  home_show_flash_sale: string;
  flash_sale_badge: string;
  flash_sale_title: string;
  flash_sale_subtitle: string;
  flash_sale_cta_text: string;
  flash_sale_cta_href: string;
  flash_sale_end_date: string; // ISO string or empty

  // Homepage Seller Spotlight Banner
  home_show_seller_promo: string;
  seller_promo_badge: string;
  seller_promo_title: string;
  seller_promo_subtitle: string;
  seller_promo_cta_text: string;
  seller_promo_cta_href: string;
  seller_promo_bullets: string; // newline-separated

  // Homepage Ambassador Hub Banner
  home_show_ambassador_promo: string;
  ambassador_promo_badge: string;
  ambassador_promo_title: string;
  ambassador_promo_subtitle: string;
  ambassador_promo_cta_text: string;
  ambassador_promo_cta_href: string;
  ambassador_promo_bullets: string; // newline-separated

  // Shop Page
  shop_show_hero: string;
  shop_hero_slides_json: string;
  shop_show_trending: string;
  shop_trending_title: string;
  shop_search_placeholder: string;

  // Vendors Directory Page
  vendors_page_title: string;
  vendors_page_subtitle: string;
  vendors_page_cta_label: string;

  // Campuses Page
  campuses_page_title: string;
  campuses_page_subtitle: string;

  // About Page
  about_hero_badge: string;
  about_hero_title: string;
  about_hero_subtitle: string;
  about_hero_image_1: string;
  about_hero_image_2: string;
  about_hero_caption_tag: string;
  about_hero_caption_text: string;
  about_story_title: string;
  about_story_body: string;
  about_mission_title: string;
  about_mission_body: string;
  about_vision_title: string;
  about_vision_body: string;
  about_values_title: string;
  about_values_subtitle: string;
  about_values_image: string;
  about_impact_title: string;
  about_impact_body: string;
  about_show_team: string;
  about_team_title: string;
  about_team_subtitle: string;
  about_founder_name: string;
  about_founder_role: string;
  about_founder_bio: string;
  about_founder_photo: string;
  about_cofounder_name: string;
  about_cofounder_role: string;
  about_cofounder_bio: string;
  about_cofounder_photo: string;
  about_alumni_team_name: string;
  about_alumni_team_bio: string;
  about_cta_title: string;
  about_cta_subtitle: string;

  // Help & Support Center (/help)
  help_hero_badge: string;
  help_hero_title: string;
  help_hero_subtitle: string;
  help_response_time: string;
  help_show_ticket_form: string;
  help_faqs_json: string;

  // Trust Bar (4 Pillars)
  trust_pillars_json: string;

  // Global Footer & Community WhatsApp Banner
  community_banner_enabled: string;
  community_badge: string;
  community_title: string;
  community_description: string;
  community_cta_label: string;
  community_whatsapp_url: string;
  footer_brand_description: string;
  footer_safety_title: string;
  footer_safety_text: string;
  footer_copyright_text: string;
  footer_made_with_text: string;
}

export const DEFAULT_SHOP_HERO_SLIDES: ShopHeroSlide[] = [
  {
    id: "shop",
    title: "Shop",
    subtitle: "Verified Student Marketplace",
    image:
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1800&q=85",
  },
  {
    id: "explore",
    title: "Explore",
    subtitle: "Hostel Essentials & Campus Tech",
    image:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1800&q=85",
  },
  {
    id: "trending",
    title: "Trending",
    subtitle: "Fresh Drops From Fellow Students",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1800&q=85",
  },
  {
    id: "deals",
    title: "Deals",
    subtitle: "Semester Clearance & Student Discounts",
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1800&q=85",
  },
];

export const DEFAULT_TRUST_PILLARS: TrustPillar[] = [
  {
    title: "100% Student Verified",
    desc: "All vendors are verified students",
  },
  {
    title: "Safe & Secure Payments",
    desc: "Shop with confidence",
  },
  {
    title: "Fast Campus Delivery",
    desc: "Get your items quickly",
  },
  {
    title: "Dedicated Support",
    desc: "We're always here to help",
  },
];

export const DEFAULT_HELP_FAQS: HelpFaqItem[] = [
  {
    id: "buy-1",
    category: "buying",
    question: "How do I find products specifically on my university campus?",
    answer:
      "Visit the Shop or Campuses page and select your university from the campus filter bar. Every product and vendor card displays the seller's campus so you only meet peers within walking distance.",
    actionLabel: "Browse by campus",
    actionHref: "/campuses",
  },
  {
    id: "buy-2",
    category: "buying",
    question: "How does the 'Chat Vendor on WhatsApp' button work?",
    answer:
      "Every product page and vendor directory card links directly to the verified vendor's WhatsApp number with a pre-filled message containing the item title, price, and product link—so you can ask questions or agree on a meetup spot immediately.",
    actionLabel: "Browse verified stores",
    actionHref: "/vendors",
  },
  {
    id: "buy-3",
    category: "buying",
    question: "How do I track my order after checkout?",
    answer:
      "Sign in and open My Orders from the top menu. You can view real-time status milestones (Pending, Confirmed, Delivered), see your meetup location, chat the vendor on WhatsApp, or confirm receipt once you've inspected the item.",
    actionLabel: "Go to My Orders",
    actionHref: "/orders",
  },
  {
    id: "escrow-1",
    category: "escrow",
    question: "How does Escrow Protection keep my money safe?",
    answer:
      "When you pay with Escrow Protection, your payment is held securely by Ọjà rather than sent immediately to the seller. Funds are only scheduled for vendor payout after delivery is confirmed and the 24-hour inspection window passes without an active dispute.",
  },
  {
    id: "escrow-2",
    category: "escrow",
    question: "What is the 24-hour dispute window and how do I open a dispute?",
    answer:
      "After an order is marked delivered, buyers have a 24-hour inspection window. If an item is damaged, counterfeit, significantly different from the listing, or never arrived, open the order inside My Orders and click 'Open Dispute' with a clear description and photo evidence. Our admin team freezes the escrow payout and mediates a refund or resolution.",
    actionLabel: "Open My Orders",
    actionHref: "/orders",
  },
  {
    id: "escrow-3",
    category: "escrow",
    question: "What happens if I don't confirm delivery within 24 hours?",
    answer:
      "If no dispute is raised within the 24-hour inspection window after delivery, the order automatically finalizes and the vendor's payout is queued for release. Always inspect your item promptly upon handover.",
  },
  {
    id: "sell-1",
    category: "selling",
    question: "How do I open a student storefront on Ọjà?",
    answer:
      "Register as a vendor with your campus, active WhatsApp number, and student ID or business verification details. Once reviewed and approved by campus admins, you can customize your storefront template and start listing products right away.",
    actionLabel: "Register as a vendor",
    actionHref: "/auth/register?role=vendor",
  },
  {
    id: "sell-2",
    category: "selling",
    question: "Can I customize how my storefront looks?",
    answer:
      "Yes. Inside your Vendor Dashboard under Customize Storefront, you can upload a logo and banner, choose your brand color, and switch between 4 storefront layouts: Grid, List, Showcase, and Lookbook.",
    actionLabel: "Open Storefront Studio",
    actionHref: "/dashboard/customize",
  },
  {
    id: "sell-3",
    category: "selling",
    question: "How and when do vendors receive payouts?",
    answer:
      "Add and verify your Nigerian bank account inside Dashboard → Wallet. For escrow orders, funds become eligible for payout after the buyer confirms delivery or the 24-hour dispute window closes without an open dispute.",
    actionLabel: "Manage Vendor Wallet",
    actionHref: "/dashboard/wallet",
  },
  {
    id: "sell-4",
    category: "selling",
    question: "How do Founding Vendor coupons work?",
    answer:
      "If you received a Founding Vendor coupon code from a Campus Ambassador or Ọjà campaign, enter it on Dashboard → Activate to unlock storefront access without paying the standard subscription fee.",
  },
  {
    id: "safety-1",
    category: "safety",
    question: "Where should I meet a seller on campus?",
    answer:
      "Always meet in daylight at busy, public campus landmarks—such as the University Library steps, Student Union Building (SUB), faculty foyers, or campus cafeterias. Never send off-platform advance transfers for uninspected goods.",
    actionLabel: "Read Campus Safety Guide",
    actionHref: "/safety",
  },
  {
    id: "safety-2",
    category: "safety",
    question: "How do I report a suspicious listing or vendor?",
    answer:
      "Use the Report option on the product or review, or submit the Support Form below with the store name, product link, and screenshots. Our moderation team investigates reports urgently and suspends fraudulent accounts.",
  },
  {
    id: "safety-3",
    category: "safety",
    question: "I forgot my password or need to verify my email—what should I do?",
    answer:
      "Use the Forgot Password page to request a secure reset link to your registered email address. If you don't see the email within 2 minutes, check your spam folder or message our support team below.",
    actionLabel: "Reset Password",
    actionHref: "/auth/forgot-password",
  },
  {
    id: "amb-1",
    category: "ambassadors",
    question: "How do Campus Ambassadors earn bounties?",
    answer:
      "Activate your profile inside the Campus Ambassador Hub to receive your referral link and downloadable QR poster. You earn direct cash bounties whenever referred student vendors qualify on your campus, and you can request payouts directly to your bank account.",
    actionLabel: "Visit Ambassador Hub",
    actionHref: "/ambassador",
  },
];

export const DEFAULT_SITE_CMS: SiteCmsConfig = {
  // Branding & Global SEO
  site_logo_url: DEFAULT_SITE_LOGO_URL,
  site_name: "ọjà",
  seo_meta_title: "ọjà | Multi-Vendor Marketplace for Nigerian University Students",
  seo_meta_description:
    "Buy and sell textbooks, fashion, tech gadgets, and hostel essentials from verified student vendors across UNILAG, UI, and OAU on ọjà.",
  support_email: "ojamarketsquare26@gmail.com",
  support_phone: "+234 812 345 6789",

  // Announcement Bar
  announcement_enabled: "true",
  announcement_bar: "Semester Rush Deals: Up to 40% Off",
  announcement_left_text: "Free On-Campus Pickup Points",
  announcement_right_text: "100% Student Verified Vendors",
  announcement_cta_label: "Become a Seller",
  announcement_cta_href: "/auth/register?role=vendor",

  // Homepage Hero
  hero_badge: "⚡ VERIFIED STUDENT MERCHANTS ONLY",
  hero_title: "Latest Campus Gear & Essentials",
  hero_subtitle:
    "Buy and sell textbooks, laptops, smartphones, hostel appliances, and thrift streetwear directly from verified student vendors across UNILAG, UI, OAU, FUTA, and 50+ Nigerian universities.",
  hero_cta_text: "Shop Now",
  hero_cta_href: "/shop",
  hero_secondary_cta_text: "Browse Collection",
  hero_secondary_cta_href: "/shop",

  // Homepage Section Visibility & Headings
  home_show_categories: "true",
  home_categories_title: "Shop by Categories",
  home_categories_subtitle:
    "Curated departments tailored to campus lifestyles and student budgets",
  home_show_new_arrivals: "true",
  home_new_arrivals_badge: "Live Campus Catalog",
  home_new_arrivals_title: "New Arrivals",
  home_recommended_title: "Recommended For You",
  home_show_featured_vendors: "true",
  home_featured_vendors_title: "Featured Campus Stores",
  home_featured_vendors_subtitle:
    "Top rated student entrepreneurs with active storefronts",

  // Homepage Flash Sale Banner
  home_show_flash_sale: "true",
  flash_sale_badge: "Semester Rush Deals",
  flash_sale_title: "Up To 50% Off Campus Essentials",
  flash_sale_subtitle:
    "Limited inventory discounts from student vendors wrapping up their clearance sales.",
  flash_sale_cta_text: "Shop Flash Sale Now",
  flash_sale_cta_href: "/shop?filter=sale",
  flash_sale_end_date: "",

  // Homepage Seller Spotlight Banner
  home_show_seller_promo: "true",
  seller_promo_badge: "Student Seller Community",
  seller_promo_title: "Turn Your Drip or Skills Into Campus Income",
  seller_promo_subtitle:
    "Launch your storefront in under 3 minutes. Pick your storefront layout, upload items, and receive WhatsApp orders.",
  seller_promo_cta_text: "Register Your Store",
  seller_promo_cta_href: "/auth/register?role=vendor",
  seller_promo_bullets: [
    "Zero upfront listing fees for student sellers",
    "Choice of 4 custom storefront layouts",
    "Direct WhatsApp orders with safe Escrow",
  ].join("\n"),

  // Homepage Ambassador Hub Banner
  home_show_ambassador_promo: "true",
  ambassador_promo_badge: "Campus Ambassador Hub",
  ambassador_promo_title: "Represent ọjà & Earn On Every Referral",
  ambassador_promo_subtitle:
    "Empower peers in your hostel and faculty to buy and sell safely. Earn direct cash bounties on every vendor and student you onboard.",
  ambassador_promo_cta_text: "Join Ambassador Hub",
  ambassador_promo_cta_href: "/ambassador",
  ambassador_promo_bullets: [
    "Custom QR codes & flyers for campus notice boards",
    "Direct cash bounties paid into your bank account",
    "Real-time dashboard tracking signups & earnings",
  ].join("\n"),

  // Shop Page
  shop_show_hero: "true",
  shop_hero_slides_json: JSON.stringify(DEFAULT_SHOP_HERO_SLIDES),
  shop_show_trending: "true",
  shop_trending_title: "Trending Campus Drops",
  shop_search_placeholder: "Search campus drops & goods...",

  // Vendors Directory Page
  vendors_page_title: "Verified Campus Storefronts",
  vendors_page_subtitle:
    "Discover peer-owned campus stores across all universities and campuses. Chat with student sellers directly on WhatsApp.",
  vendors_page_cta_label: "Become a Seller",

  // Campuses Page
  campuses_page_title: "Find Sellers On Your Campus",
  campuses_page_subtitle:
    "Trade with verified students in your university halls, faculty quads, and campus pickup points with zero shipping delays.",

  // About Page
  about_hero_badge: "About Ọjà Campus Market Square",
  about_hero_title:
    "Connecting Nigerian University Students Through a Safe, Trusted Campus Marketplace",
  about_hero_subtitle:
    "Buy, sell, and discover textbooks, gadgets, fashion, hostel essentials, and student services directly within your university community—with verified student vendors, direct WhatsApp communication, and escrow-backed safety.",
  about_hero_image_1:
    "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=900&q=85",
  about_hero_image_2:
    "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=600&q=85",
  about_hero_caption_tag: "Nigeria",
  about_hero_caption_text: "Peer-to-peer commerce built for campus life.",
  about_story_title: "Built From Real Campus Frustrations",
  about_story_body:
    "Ọjà Campus Market Square started with a simple observation across Nigerian universities: students constantly need affordable textbooks, gadgets, thrift fashion, hostel essentials, and campus services—yet trading relied on scattered WhatsApp statuses, risky unverified DMs, and expensive interstate delivery fees.\n\nWe built Ọjà to bring every trusted campus seller and buyer into one organized, searchable, and student-verified digital square—so whether you are shopping between lectures or building your first student brand from your hostel room, campus commerce feels effortless and safe.",
  about_mission_title: "Our Mission",
  about_mission_body:
    "To empower Nigerian university students with a reliable, campus-first marketplace where anyone can discover affordable essentials, launch a branded storefront in minutes, and trade confidently with verified peers.",
  about_vision_title: "Our Vision for the Future",
  about_vision_body:
    "To become Africa's leading student commerce ecosystem—connecting millions of university students across campuses to save money, earn real income, and turn student hustles into thriving businesses.",
  about_values_title: "Why Students Love Ọjà",
  about_values_subtitle:
    "Designed around the real pace, budget, and safety needs of Nigerian university life.",
  about_values_image:
    "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=900&q=85",
  about_impact_title: "Building Stronger Campus Economies Across Nigeria",
  about_impact_body:
    "Every order on Ọjà keeps value inside the student community. When a student buys a laptop charger, textbook, or custom outfit from a verified peer on campus, they save money and delivery time while helping a fellow student fund their tuition, skills, and entrepreneurship journey. Through our Campus Ambassador Hub, students also earn direct cash bounties for growing safe trade in their faculties and hostels.",
  about_show_team: "true",
  about_team_title: "Meet the People Behind Ọjà",
  about_team_subtitle:
    "Built by builders who understand Nigerian campus life firsthand—driven by trust, student entrepreneurship, and community.",
  about_founder_name: "Ayomide Enoch",
  about_founder_role: "Founder & Product Lead, Ọjà Campus Market Square",
  about_founder_bio:
    "Passionate about empowering Nigerian university students through practical technology. Founded Ọjà to give campus entrepreneurs a real storefront and give student buyers a safer, smarter way to shop right on campus.",
  about_founder_photo: "",
  about_cofounder_name: "Damilola Joshua",
  about_cofounder_role: "Co-Founder, Ọjà Campus Market Square",
  about_cofounder_bio:
    "Co-leading strategy, campus operations, and student ecosystem growth to connect verified university sellers with buyers across Nigerian campuses.",
  about_cofounder_photo: "",
  about_alumni_team_name: "QUAD — Student Alumni Team",
  about_alumni_team_bio:
    "A dedicated student alumni team supporting Ọjà's product execution, campus onboarding, and trusted peer-to-peer trade standards across Nigerian universities.",
  about_cta_title: "Ready to Trade Smarter on Your Campus?",
  about_cta_subtitle:
    "Explore verified student deals, open your own campus storefront in under 3 minutes, join our WhatsApp community, or represent Ọjà as a Campus Ambassador.",

  // Help & Support Center (/help)
  help_hero_badge: "Help & Support Center",
  help_hero_title: "How can we help you today?",
  help_hero_subtitle:
    "Find clear guides for buying safely on campus, escrow protection and 24-hour disputes, managing your student storefront, or reach our support team directly.",
  help_response_time:
    "2–4 hours for escrow/order disputes; within 24 hours for general enquiries.",
  help_show_ticket_form: "true",
  help_faqs_json: JSON.stringify(DEFAULT_HELP_FAQS),

  // Trust Bar
  trust_pillars_json: JSON.stringify(DEFAULT_TRUST_PILLARS),

  // Footer & Community
  community_banner_enabled: "true",
  community_badge: "Contact & Community",
  community_title: "Join the ọjà Family",
  community_description:
    "Connect with fellow student buyers, verified campus sellers, and our support team directly on WhatsApp. Stay in the loop with flash deals, promo codes, and campus giveaways!",
  community_cta_label: "Join ọjà Family",
  community_whatsapp_url: "https://chat.whatsapp.com/JayElX9hkHxI0aikwX4aHH",
  footer_brand_description:
    "The premier student-to-student marketplace across Nigerian universities. Buy and sell textbooks, fashion, tech gadgets, and hostel essentials with zero stress.",
  footer_safety_title: "Student Safety First:",
  footer_safety_text:
    "ọjà connects student buyers with student sellers. We strongly recommend meeting in daylight at public campus hubs (Library quad, SUB, faculty foyers) to inspect goods before payment.",
  footer_copyright_text: "ọjà Technologies Ltd. All rights reserved.",
  footer_made_with_text: "Built for Nigerian Students",
};

export const ALL_CMS_SETTING_KEYS = Object.keys(
  DEFAULT_SITE_CMS
) as Array<keyof SiteCmsConfig>;

export const LEGACY_SUPPORT_EMAILS = new Set([
  "support@campustrade.ng",
  "support@ojacampusmarketsquare.com",
  "support@xn--j-sfa590u.com",
  "safety@unitrade.ng",
]);

export function resolveSupportEmail(value?: string | null): string {
  const trimmed = (value || "").trim();
  if (!trimmed || LEGACY_SUPPORT_EMAILS.has(trimmed.toLowerCase())) {
    return DEFAULT_SITE_CMS.support_email;
  }
  return trimmed;
}

export function mergeSiteCms(
  raw: Record<string, string | undefined | null>
): SiteCmsConfig {
  const merged = { ...DEFAULT_SITE_CMS };
  for (const key of ALL_CMS_SETTING_KEYS) {
    const val = raw[key];
    if (typeof val === "string" && val.length > 0) {
      merged[key] = val;
    } else if (
      val === "" &&
      (key === "flash_sale_end_date" ||
        key === "about_founder_photo" ||
        key.endsWith("_enabled") ||
        key.includes("_show_"))
    ) {
      merged[key] = val;
    }
  }
  merged.site_logo_url = resolveSiteLogoUrl(raw.site_logo_url);
  merged.support_email = resolveSupportEmail(raw.support_email);
  return merged;
}

export function isCmsFlagEnabled(value?: string | null, defaultValue = true): boolean {
  if (value === undefined || value === null || value === "") return defaultValue;
  return value.toLowerCase() !== "false" && value !== "0";
}

export function parseBullets(raw?: string | null, fallback: string[] = []): string[] {
  if (!raw || !raw.trim()) return fallback;
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : fallback;
}

export function parseShopHeroSlides(raw?: string | null): ShopHeroSlide[] {
  if (!raw) return DEFAULT_SHOP_HERO_SLIDES;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_SHOP_HERO_SLIDES;
    }
    const valid = parsed
      .filter(
        (s: any) =>
          s &&
          typeof s.title === "string" &&
          s.title.trim().length > 0 &&
          typeof s.image === "string" &&
          s.image.trim().length > 0
      )
      .map((s: any, idx: number) => ({
        id: String(s.id || `slide-${idx + 1}`),
        title: String(s.title).trim(),
        subtitle: String(s.subtitle || "").trim(),
        image: String(s.image).trim(),
      }));
    return valid.length > 0 ? valid : DEFAULT_SHOP_HERO_SLIDES;
  } catch {
    return DEFAULT_SHOP_HERO_SLIDES;
  }
}

export function parseTrustPillars(raw?: string | null): TrustPillar[] {
  if (!raw) return DEFAULT_TRUST_PILLARS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_TRUST_PILLARS;
    }
    const valid = parsed
      .filter((p: any) => p && typeof p.title === "string" && p.title.trim())
      .map((p: any) => ({
        title: String(p.title).trim(),
        desc: String(p.desc || "").trim(),
      }));
    return valid.length > 0 ? valid : DEFAULT_TRUST_PILLARS;
  } catch {
    return DEFAULT_TRUST_PILLARS;
  }
}

const VALID_FAQ_CATEGORIES = new Set<HelpFaqCategory>([
  "buying",
  "escrow",
  "selling",
  "safety",
  "ambassadors",
]);

export function parseHelpFaqs(raw?: string | null): HelpFaqItem[] {
  if (!raw) return DEFAULT_HELP_FAQS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_HELP_FAQS;
    }
    const valid = parsed
      .filter(
        (item: any) =>
          item &&
          typeof item.question === "string" &&
          item.question.trim() &&
          typeof item.answer === "string" &&
          item.answer.trim()
      )
      .map((item: any, idx: number) => {
        const cat = VALID_FAQ_CATEGORIES.has(item.category)
          ? (item.category as HelpFaqCategory)
          : "buying";
        return {
          id: String(item.id || `faq-${idx + 1}`),
          category: cat,
          question: String(item.question).trim(),
          answer: String(item.answer).trim(),
          actionLabel: item.actionLabel
            ? String(item.actionLabel).trim()
            : undefined,
          actionHref: item.actionHref
            ? String(item.actionHref).trim()
            : undefined,
        };
      });
    return valid.length > 0 ? valid : DEFAULT_HELP_FAQS;
  } catch {
    return DEFAULT_HELP_FAQS;
  }
}

/**
 * Built-in system pages that have dedicated routes and can be overridden
 * directly from `/admin/cms/pages`.
 */
export interface SystemPageTemplate {
  slug: string;
  route: string;
  title: string;
  description: string;
  metaTitle: string;
  metaDescription: string;
  defaultMarkdown: string;
}

export const SYSTEM_CMS_PAGES: SystemPageTemplate[] = [
  {
    slug: "about",
    route: "/about",
    title: "About ọjà",
    description:
      "Adds a custom editorial story section to the About page and customizes its SEO metadata.",
    metaTitle: "About ọjà | University Student Marketplace",
    metaDescription:
      "Learn more about ọjà, our mission to empower student sellers, and our safe campus trading network.",
    defaultMarkdown: `## Our Story

ọjà was created to give Nigerian university students a safe, fast, and trusted digital marketplace built specifically for campus life.

## How We Keep Campus Trading Safe

- **Student Verification:** Every vendor undergoes campus verification before listing products.
- **Escrow Protection:** Buyers can check out safely and confirm item condition before payouts are released.
- **Direct Campus Meetups:** Meet at familiar, daylight campus hubs like the Library quad, SUB, or faculty foyers.`,
  },
  {
    slug: "safety",
    route: "/safety",
    title: "Campus Safety & Anti-Scam Guide",
    description:
      "Controls the live /safety page guidelines and anti-scam advice shown to buyers and sellers.",
    metaTitle: "Campus Safety & Anti-Scam Guide | ọjà",
    metaDescription:
      "Crucial guidelines for safe peer-to-peer product transactions on university campuses.",
    defaultMarkdown: `## 1. Always Meet in Daylight at Public Campus Spots

Arrange handshakes at well-known, busy campus landmarks such as the University Library steps, Student Union Building (SUB), faculty cafeterias, or sports complexes. Avoid secluded quarters or private rooms after dark.

## 2. Inspect the Item Thoroughly Before Confirming Delivery

Check electronic gadgets (test cameras, Wi-Fi, battery health, charging ports, and screen response). For textbooks, verify edition and syllabus alignment. For clothing, verify sizes and fabric quality.

## 3. Never Send Off-Platform Advance Payments for Uninspected Goods

Do not wire money or transfer deposits directly to an unverified seller before inspecting the product in person. Use ọjà Escrow or meet in person at a verified campus pickup hub.

## 4. Verify Student Status

All approved vendors on ọjà have verified campus credentials. If something looks suspicious or too good to be true, ask to see their student ID card or report the listing to platform admins immediately.`,
  },
  {
    slug: "terms",
    route: "/terms",
    title: "Terms of Service",
    description:
      "Controls the live /terms legal agreement linked in the footer and registration screens.",
    metaTitle: "Terms of Service | ọjà",
    metaDescription:
      "Terms and conditions governing use of the ọjà campus marketplace platform.",
    defaultMarkdown: `## 1. Acceptance of Terms

By accessing and using ọjà, you acknowledge that you are an active student, vendor, or authorized visitor, and agree to adhere to these terms and university campus rules.

## 2. Vendor Conduct & Prohibited Items

Student vendors agree to list only genuine, legal items. The listing of exam leakages, pirated digital course packs, alcohol, controlled substances, weapons, or contraband is strictly prohibited and leads to immediate suspension and reporting to university authorities.

## 3. In-Person Handshakes, Escrow & Fulfillment

ọjà facilitates peer discovery and optional escrow protection. Physical condition inspection and item handovers should be conducted in designated public campus locations. Disputes must be opened within the 24-hour dispute window after delivery confirmation.`,
  },
  {
    slug: "privacy",
    route: "/privacy",
    title: "Privacy Policy",
    description:
      "Controls the live /privacy policy page linked across the site footer and auth pages.",
    metaTitle: "Privacy Policy | ọjà",
    metaDescription:
      "How ọjà collects, secures, and protects student buyer and vendor information.",
    defaultMarkdown: `## Information We Collect

We collect your name, campus affiliation, email address, phone/WhatsApp number, and store information to facilitate smooth communications between student buyers and student vendors.

## Data Security

Your passwords are cryptographically hashed using industry-standard bcrypt. We never sell student data or share contact details with unauthorized third parties.

## Your Rights & Support

You may update your profile details or request account removal at any time by contacting our support team.`,
  },
  {
    slug: "help",
    route: "/help",
    title: "Help & Support Center",
    description:
      "Adds an optional custom notice, office hours, or extra FAQs to the live /help support page.",
    metaTitle: "Help & Support Center | Ọjà Campus Market Square",
    metaDescription:
      "Get help with buying, escrow protection, 24-hour disputes, student storefronts, and campus safety on Ọjà.",
    defaultMarkdown: `## Support Hours & Response Times

Our campus support team responds to WhatsApp and email enquiries daily from **8:00 AM – 8:00 PM WAT**.

- **Order & Escrow Disputes:** Prioritized within 2–4 hours when submitted with your Order Number.
- **Vendor Verification:** Reviewed within 24 hours after uploading valid campus credentials.`,
  },
  {
    slug: "vendor-guidelines",
    route: "/vendor-guidelines",
    title: "Student Vendor Code of Conduct",
    description:
      "Controls the live /vendor-guidelines page linked during vendor onboarding and in the footer.",
    metaTitle: "Seller Code of Conduct | ọjà",
    metaDescription:
      "Essential guidelines for running a verified, trusted, and high-converting campus store on ọjà.",
    defaultMarkdown: `## Accurate Product Conditions

Always declare whether an item is Brand New, Like New, Good, or Fair. Upload real photographs of the actual items you have in stock.

## Responsive WhatsApp Communications

Respond promptly to buyer inquiries and arrange clear hand-off appointments at designated campus landmarks during daylight hours.

## Zero Tolerance for Counterfeits or Scams

Deceptive listings or counterfeit goods result in immediate account revocation, forfeiture of escrow payouts, and reporting to university authorities.`,
  },
];

export const SYSTEM_CMS_SLUGS = new Set(SYSTEM_CMS_PAGES.map((p) => p.slug));
