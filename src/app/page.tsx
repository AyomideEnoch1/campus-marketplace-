import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  CheckCircle,
  Headphones,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Truck,
} from "lucide-react";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { FlashSaleCountdown } from "@/components/marketplace/FlashSaleCountdown";
import { SearchBar } from "@/components/marketplace/SearchBar";
import { HomeNewsletterBar } from "@/components/marketplace/HomeNewsletterBar";
import { formatNGN } from "@/lib/utils";
import { getCategoryImage } from "@/lib/category-images";
import { getCachedHomepageData } from "@/lib/db/queries";
import { isCmsFlagEnabled, parseBullets } from "@/lib/cms";

export const revalidate = 60;

function cleanHeroBadge(text?: string | null): string {
  const cleaned = (text || "")
    .replace(/^(?:[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE0F]|\s)+/, "")
    .trim();
  return cleaned || "LIMITED TIME ONLY";
}

function splitHeroTitle(title?: string | null): [string, string] {
  const raw = (title || "Shop Smart, Save More on Campus").trim();
  const commaIdx = raw.indexOf(",");
  if (commaIdx > 0 && commaIdx < raw.length - 1) {
    return [raw.slice(0, commaIdx + 1).trim(), raw.slice(commaIdx + 1).trim()];
  }
  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length <= 2) return [raw, ""];
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

export default async function HomePage() {
  const { categories, newArrivals, vendors, cmsSettings } =
    await getCachedHomepageData();

  const showCategories = isCmsFlagEnabled(cmsSettings.home_show_categories, true);
  const showNewArrivals = isCmsFlagEnabled(cmsSettings.home_show_new_arrivals, true);
  const showFlashSale = isCmsFlagEnabled(cmsSettings.home_show_flash_sale, true);
  const showSellerPromo = isCmsFlagEnabled(cmsSettings.home_show_seller_promo, true);
  const showAmbassadorPromo = isCmsFlagEnabled(
    cmsSettings.home_show_ambassador_promo,
    true
  );
  const showFeaturedVendors = isCmsFlagEnabled(
    cmsSettings.home_show_featured_vendors,
    true
  );

  const sellerBullets = parseBullets(cmsSettings.seller_promo_bullets, [
    "Zero upfront listing fees for student sellers",
    "Choice of 4 custom storefront layouts",
    "Direct WhatsApp orders with safe Escrow",
  ]);
  const ambassadorBullets = parseBullets(cmsSettings.ambassador_promo_bullets, [
    "Custom QR codes & flyers for campus notice boards",
    "Direct cash bounties paid into your bank account",
    "Real-time dashboard tracking signups & earnings",
  ]);

  const [heroLine1, heroLine2] = splitHeroTitle(cmsSettings.hero_title);
  const heroBadge = cleanHeroBadge(cmsSettings.hero_badge);

  // Pick the best live product for the "Deal of the Day" card (discounted/promo first, else newest)
  const dealProduct: any =
    newArrivals.find(
      (p: any) =>
        p.activePromo ||
        (p.comparePrice && Number(p.comparePrice) > Number(p.effectivePrice ?? p.price))
    ) || newArrivals[0] || null;

  const dealEffectivePrice = dealProduct
    ? Number(dealProduct.effectivePrice ?? dealProduct.price ?? 0)
    : 0;
  const dealComparePrice = dealProduct
    ? Number(
        dealProduct.comparePrice && Number(dealProduct.comparePrice) > dealEffectivePrice
          ? dealProduct.comparePrice
          : dealProduct.activePromo && Number(dealProduct.price) > dealEffectivePrice
          ? dealProduct.price
          : 0
      )
    : 0;
  const dealStock = dealProduct ? Math.max(1, Number(dealProduct.stock ?? 1)) : 0;
  const dealStockPercent = Math.min(92, Math.max(18, Math.round((dealStock / 25) * 100)));
  const dealImage =
    dealProduct?.images?.[0]?.url || "/images/hero-shopping-cart.png";

  // Pick a crisp hero showcase image from live catalog or fallback
  const heroShowcaseProduct: any = newArrivals[1] || newArrivals[0] || null;
  const heroImageUrl =
    heroShowcaseProduct?.images?.[0]?.url || "/images/hero-shopping-cart.png";

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Mobile Quick Search Bar (< lg) */}
      <div className="lg:hidden px-4 pt-3 pb-1">
        <div className="flex items-center gap-2 max-w-2xl mx-auto">
          <div className="flex-1">
            <SearchBar placeholder="Search textbooks, gadgets, fashion..." />
          </div>
          <Link
            prefetch={false}
            href="/shop?openFilters=true"
            className="w-10 h-10 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-neutral-700 hover:border-[#0D261C] transition-colors shrink-0"
            title="Filters"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. HERO BANNER (Deep Forest Green Split Editorial Card)    */}
      {/* ========================================================= */}
      <section className="pt-3 sm:pt-5 pb-4">
        <div className="container mx-auto px-4">
          <div className="relative overflow-hidden rounded-3xl bg-[#0D261C] text-white shadow-lg">
            {/* Subtle ambient forest depth */}
            <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-[#EA580C]/10 blur-3xl" />

            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 px-6 py-8 sm:px-10 sm:py-11 lg:px-14 lg:py-14 relative z-10">
              {/* Left Column: Copy, 3 Trust Icons & Primary CTA */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6">
                <div className="inline-flex items-center px-3 py-1 rounded-md bg-white/10 border border-white/15 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-emerald-100">
                  {heroBadge}
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.06]">
                  <span className="block text-white">{heroLine1}</span>
                  {heroLine2 && (
                    <span className="block text-[#F05A28] mt-1">{heroLine2}</span>
                  )}
                </h1>

                <p className="text-xs sm:text-sm md:text-base text-emerald-100/80 max-w-lg leading-relaxed">
                  {cmsSettings.hero_subtitle ||
                    "Discover verified deals on textbooks, laptops, fashion, and hostel essentials across Nigerian university campuses."}
                </p>

                {/* 3 Circular Trust Icons Strip */}
                <div className="grid grid-cols-3 gap-3 sm:gap-5 max-w-lg pt-1">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-[#0D261C] flex items-center justify-center shrink-0 shadow-xs">
                      <Tag className="w-4 h-4" />
                    </div>
                    <div className="leading-tight min-w-0">
                      <p className="text-[11px] sm:text-xs font-bold text-white truncate">
                        Best Prices
                      </p>
                      <p className="text-[10px] text-emerald-200/70 truncate">
                        Campus-friendly
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-[#0D261C] flex items-center justify-center shrink-0 shadow-xs">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="leading-tight min-w-0">
                      <p className="text-[11px] sm:text-xs font-bold text-white truncate">
                        Secure Escrow
                      </p>
                      <p className="text-[10px] text-emerald-200/70 truncate">
                        Protected pay
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-[#0D261C] flex items-center justify-center shrink-0 shadow-xs">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div className="leading-tight min-w-0">
                      <p className="text-[11px] sm:text-xs font-bold text-white truncate">
                        Fast Pickup
                      </p>
                      <p className="text-[10px] text-emerald-200/70 truncate">
                        On-campus
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary CTA */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    prefetch={false}
                    href={cmsSettings.hero_cta_href || "/shop"}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#EA580C] hover:bg-[#D94A08] text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-orange-950/30 transition-all active:scale-95"
                  >
                    <span>{cmsSettings.hero_cta_text || "Explore Collection"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    prefetch={false}
                    href={cmsSettings.seller_promo_cta_href || "/auth/register?role=vendor"}
                    className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors"
                  >
                    <span>Start Selling</span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Editorial Product Showcase + Floating Discount Badge */}
              <div className="lg:col-span-5 flex items-center justify-center relative">
                <div className="relative w-full max-w-[360px] aspect-[4/3] sm:aspect-square rounded-2xl bg-[#EAE0D5]/10 border border-white/10 overflow-hidden flex items-center justify-center p-4">
                  {/* Soft warm pedestal backdrop */}
                  <div className="absolute bottom-0 inset-x-6 h-20 rounded-t-3xl bg-[#E7DCD0]/90" />
                  <div className="relative w-full h-full rounded-xl overflow-hidden shadow-2xl z-10 bg-white/95">
                    <Image
                      src={heroImageUrl}
                      alt={heroShowcaseProduct?.title || "Campus marketplace featured collection"}
                      fill
                      priority
                      sizes="(max-width: 1024px) 90vw, 380px"
                      className="object-cover"
                    />
                  </div>

                  {/* Floating Coral-Orange Circular Discount Badge */}
                  <div className="absolute top-3 right-3 z-20 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#EA580C] text-white flex flex-col items-center justify-center text-center shadow-xl border-2 border-[#0D261C]/20">
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider leading-none opacity-95">
                      Up To
                    </span>
                    <span className="text-xl sm:text-2xl font-black leading-none my-0.5 tabular-nums">
                      50%
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider leading-none opacity-95">
                      Off
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. 4-COLUMN WARM CREAM FEATURE TRUST STRIP                */}
      {/* ========================================================= */}
      <section className="py-3">
        <div className="container mx-auto px-4">
          <div className="rounded-2xl bg-[#FBF5F0] border border-[#F2E6DC] px-5 py-4 sm:px-8 sm:py-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="flex items-center gap-3">
                <Truck className="w-6 h-6 text-[#0D261C] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-neutral-900 truncate">
                    Campus Pickup
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    Free safe meetup points
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <RotateCcw className="w-6 h-6 text-[#0D261C] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-neutral-900 truncate">
                    Escrow Guarantee
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    Inspect before release
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Award className="w-6 h-6 text-[#0D261C] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-neutral-900 truncate">
                    Verified Sellers
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    ID-screened merchants
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Headphones className="w-6 h-6 text-[#0D261C] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-neutral-900 truncate">
                    24/7 Support
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    We&apos;re here to help
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. SHOP BY CATEGORY (Centered Heading + 5 Framed Cards)   */}
      {/* ========================================================= */}
      {showCategories && categories.length > 0 && (
        <section className="py-8 sm:py-10">
          <div className="container mx-auto px-4">
            <div className="text-center mb-6 sm:mb-8">
              <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight">
                {cmsSettings.home_categories_title || "Shop By Category"}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
              {categories.slice(0, 5).map((cat: any) => (
                <Link
                  prefetch={false}
                  key={cat.id}
                  href={`/shop?category=${cat.slug}`}
                  className="group rounded-2xl bg-white border border-neutral-200/80 overflow-hidden shadow-2xs hover:shadow-md hover:border-neutral-300 transition-all flex flex-col"
                >
                  <div className="relative aspect-[4/3] sm:aspect-square w-full bg-[#F5EFEA] overflow-hidden">
                    <Image
                      src={getCategoryImage(cat.slug)}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="py-3.5 px-3 text-center bg-white">
                    <h3 className="text-xs sm:text-sm font-bold text-neutral-900 line-clamp-1">
                      {cat.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500 group-hover:text-[#EA580C] mt-0.5 transition-colors">
                      <span>Shop Now</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {categories.length > 5 && (
              <div className="text-center mt-5">
                <Link
                  prefetch={false}
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 hover:text-[#EA580C] transition-colors"
                >
                  <span>Browse all {categories.length} campus categories</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 4. DEAL OF THE DAY (Warm Cream Split + White Product Card)*/}
      {/* ========================================================= */}
      {showFlashSale && (
        <section className="py-4 sm:py-6">
          <div className="container mx-auto px-4">
            <div className="rounded-3xl bg-[#FBF5F0] border border-[#F2E6DC] p-5 sm:p-8 lg:p-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                {/* Left Copy */}
                <div className="lg:col-span-5 space-y-3 sm:space-y-4">
                  <span className="block text-[11px] font-extrabold uppercase tracking-widest text-[#EA580C]">
                    {cmsSettings.flash_sale_badge || "Deal of the Day"}
                  </span>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-neutral-950 tracking-tight leading-[1.1]">
                    {cmsSettings.flash_sale_title || "Grab It Before It's Gone!"}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-600 max-w-sm leading-relaxed">
                    {cmsSettings.flash_sale_subtitle ||
                      "Hurry! Limited campus stock available from verified student sellers."}
                  </p>
                  <div className="pt-1">
                    <Link
                      prefetch={false}
                      href={
                        dealProduct
                          ? `/product/${dealProduct.slug}`
                          : cmsSettings.flash_sale_cta_href || "/shop?filter=sale"
                      }
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#EA580C] hover:bg-[#D94A08] text-white font-extrabold text-xs uppercase tracking-wider shadow-sm transition-colors"
                    >
                      <span>{cmsSettings.flash_sale_cta_text || "Shop The Deal"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Right White Product Deal Card */}
                {dealProduct && (
                  <div className="lg:col-span-7">
                    <Link
                      prefetch={false}
                      href={`/product/${dealProduct.slug}`}
                      className="group block rounded-2xl bg-white border border-neutral-200/80 p-4 sm:p-6 shadow-xs hover:shadow-md transition-all"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                        <div className="sm:col-span-5">
                          <div className="relative aspect-square w-full max-w-[210px] mx-auto rounded-xl bg-neutral-50 overflow-hidden">
                            <Image
                              src={dealImage}
                              alt={dealProduct.title}
                              fill
                              sizes="(max-width: 640px) 210px, 220px"
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-7 space-y-2.5">
                          <div>
                            <h3 className="text-base sm:text-lg font-extrabold text-neutral-950 group-hover:text-[#0D261C] line-clamp-1">
                              {dealProduct.title}
                            </h3>
                            <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
                              {dealProduct.vendor?.storeName
                                ? `${dealProduct.vendor.storeName} • ${dealProduct.category?.name || "Campus Deal"}`
                                : dealProduct.category?.name || "Verified Campus Listing"}
                            </p>
                          </div>

                          <div className="flex items-baseline gap-2.5">
                            <span className="text-xl sm:text-2xl font-black text-[#EA580C] tabular-nums">
                              {formatNGN(dealEffectivePrice)}
                            </span>
                            {dealComparePrice > dealEffectivePrice && (
                              <span className="text-xs sm:text-sm font-semibold text-neutral-400 line-through tabular-nums">
                                {formatNGN(dealComparePrice)}
                              </span>
                            )}
                          </div>

                          {/* Stock scarcity bar */}
                          <div className="space-y-1.5 pt-0.5">
                            <p className="text-[11px] font-bold text-neutral-700">
                              Only {dealStock} {dealStock === 1 ? "item" : "items"} left!
                            </p>
                            <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#EA580C]"
                                style={{ width: `${dealStockPercent}%` }}
                              />
                            </div>
                          </div>

                          {/* Minimal Countdown */}
                          <FlashSaleCountdown
                            endDate={cmsSettings.flash_sale_end_date}
                            variant="minimal"
                          />
                        </div>
                      </div>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 5. NEW ARRIVALS (4-Column Clean Product Grid)             */}
      {/* ========================================================= */}
      {showNewArrivals && (
        <section className="py-8 sm:py-10">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-5 sm:mb-6">
              <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight">
                {cmsSettings.home_new_arrivals_title || "New Arrivals"}
              </h2>
              <Link
                prefetch={false}
                href="/shop?sort=newest"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#EA580C] hover:text-[#D94A08] transition-colors group"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {newArrivals.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product as any} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 6. FEATURED CAMPUS STORES (Clean Compact Strip)           */}
      {/* ========================================================= */}
      {showFeaturedVendors && vendors.length > 0 && (
        <section className="py-6 sm:py-8">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight">
                  {cmsSettings.home_featured_vendors_title || "Featured Campus Stores"}
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {cmsSettings.home_featured_vendors_subtitle ||
                    "Verified student and campus merchants"}
                </p>
              </div>
              <Link
                prefetch={false}
                href="/vendors"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#0D261C] hover:text-[#EA580C] transition-colors group"
              >
                <span>All Stores</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {vendors.slice(0, 4).map((v) => (
                <Link
                  key={v.id}
                  href={`/store/${v.slug}`}
                  prefetch={false}
                  className="group rounded-2xl bg-white border border-neutral-200/80 p-4 hover:border-neutral-300 hover:shadow-md transition-all flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-xl border border-neutral-200 overflow-hidden bg-neutral-50 shrink-0 flex items-center justify-center">
                    {v.logo ? (
                      <Image
                        src={v.logo}
                        alt={v.storeName}
                        width={48}
                        height={48}
                        sizes="48px"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="w-full h-full bg-[#0D261C] text-white flex items-center justify-center font-bold text-base">
                        {v.storeName[0]}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-sm text-neutral-950 group-hover:text-[#EA580C] truncate transition-colors">
                        {v.storeName}
                      </h3>
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    </div>
                    <p className="text-[11px] text-neutral-500 flex items-center gap-1 truncate mt-0.5">
                      <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                      <span className="truncate">{v.campus.name}</span>
                    </p>
                    <p className="text-[11px] font-semibold text-neutral-600 mt-1">
                      {v._count.products}{" "}
                      {v._count.products === 1 ? "Listing" : "Listings"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 7. SELLER & AMBASSADOR COMMUNITY CARDS (Matched Palette)  */}
      {/* ========================================================= */}
      {(showSellerPromo || showAmbassadorPromo) && (
        <section className="py-4 sm:py-6">
          <div className="container mx-auto px-4">
            <div
              className={`grid grid-cols-1 ${
                showSellerPromo && showAmbassadorPromo ? "md:grid-cols-2" : ""
              } gap-4 sm:gap-5`}
            >
              {showSellerPromo && (
                <div className="rounded-2xl bg-[#FBF5F0] border border-[#F2E6DC] p-6 sm:p-7 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[#EA580C]">
                      {cmsSettings.seller_promo_badge || "Student Seller Community"}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight leading-snug">
                      {cmsSettings.seller_promo_title ||
                        "Turn Your Drip or Skills Into Campus Income"}
                    </h3>
                    <ul className="space-y-1.5 pt-1 text-xs text-neutral-600">
                      {sellerBullets.slice(0, 3).map((b, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <Link
                      prefetch={false}
                      href={cmsSettings.seller_promo_cta_href || "/auth/register?role=vendor"}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D261C] hover:bg-[#143829] text-white font-bold text-xs uppercase tracking-wider transition-colors"
                    >
                      <span>{cmsSettings.seller_promo_cta_text || "Register Your Store"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {showAmbassadorPromo && (
                <div className="rounded-2xl bg-[#FBF5F0] border border-[#F2E6DC] p-6 sm:p-7 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[#EA580C]">
                      {cmsSettings.ambassador_promo_badge || "Campus Ambassador Hub"}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight leading-snug">
                      {cmsSettings.ambassador_promo_title ||
                        "Represent Ọjà & Earn On Every Referral"}
                    </h3>
                    <ul className="space-y-1.5 pt-1 text-xs text-neutral-600">
                      {ambassadorBullets.slice(0, 3).map((b, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <Link
                      prefetch={false}
                      href={cmsSettings.ambassador_promo_cta_href || "/ambassador"}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D261C] hover:bg-[#143829] text-white font-bold text-xs uppercase tracking-wider transition-colors"
                    >
                      <span>{cmsSettings.ambassador_promo_cta_text || "Join Ambassador Hub"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 8. DARK FOREST GREEN NEWSLETTER / EXCLUSIVE OFFERS BAR    */}
      {/* ========================================================= */}
      <HomeNewsletterBar />
    </div>
  );
}
