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
  about_story_title: string;
  about_story_body: string;
  about_mission_title: string;
  about_mission_body: string;
  about_vision_title: string;
  about_vision_body: string;
  about_values_title: string;
  about_values_subtitle: string;
  about_impact_title: string;
  about_impact_body: string;
  about_show_team: string;
  about_team_title: string;
  about_team_subtitle: string;
  about_founder_name: string;
  about_founder_role: string;
  about_founder_bio: string;
  about_founder_photo: string;
  about_cta_title: string;
  about_cta_subtitle: string;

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

export const DEFAULT_SITE_CMS: SiteCmsConfig = {
  // Branding & Global SEO
  site_logo_url: DEFAULT_SITE_LOGO_URL,
  site_name: "ọjà",
  seo_meta_title: "ọjà | Multi-Vendor Marketplace for Nigerian University Students",
  seo_meta_description:
    "Buy and sell textbooks, fashion, tech gadgets, and hostel essentials from verified student vendors across UNILAG, UI, and OAU on ọjà.",
  support_email: "support@ojacampusmarketsquare.com",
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
  about_cta_title: "Ready to Trade Smarter on Your Campus?",
  about_cta_subtitle:
    "Explore verified student deals, open your own campus storefront in under 3 minutes, join our WhatsApp community, or represent Ọjà as a Campus Ambassador.",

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
