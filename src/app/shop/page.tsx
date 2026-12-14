import type { Metadata } from "next";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  SlidersHorizontal,
  ArrowUpDown,
  X,
  RotateCcw,
  MapPin,
  Tag,
  Shirt,
  Laptop,
  Home,
  BookOpen,
  Sparkles,
  Utensils,
  Dumbbell,
  Briefcase,
  LayoutGrid,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";
import { getCategoryImage } from "@/lib/category-images";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { HorizontalProductRow } from "@/components/marketplace/HorizontalProductRow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MobileShopFilters } from "@/components/marketplace/MobileShopFilters";
import { SearchBar } from "@/components/marketplace/SearchBar";
import { SmartBackButton } from "@/components/layout/SmartBackButton";
import { ShopHeroBanner } from "@/components/marketplace/ShopHeroBanner";
import { DeviceNotificationPrompt } from "@/components/notifications/DeviceNotificationPrompt";
import { SponsoredAdSlots } from "@/components/ads/SponsoredAdSlots";
import { getActiveAdsForPlacement } from "@/lib/ads-db";
import {
  getCachedCampuses,
  getCachedCategories,
  getCachedShopSidebarVendors,
  getCachedSiteCms,
  getCachedTrendingProducts,
  queryPaginatedProducts,
} from "@/lib/db/queries";
import { isCmsFlagEnabled, parseShopHeroSlides } from "@/lib/cms";
import { DEFAULT_PAGE_SIZE, clampPage } from "@/lib/db/selects";

export const revalidate = 60;

export function generateMetadata({ searchParams }: ShopPageProps): Metadata {
  const hasFilterParams = Boolean(
    searchParams.campus ||
      searchParams.category ||
      searchParams.condition ||
      searchParams.minPrice ||
      searchParams.maxPrice ||
      searchParams.sort ||
      searchParams.q ||
      searchParams.vendor ||
      searchParams.sellerType ||
      (searchParams.page && searchParams.page !== "1")
  );

  if (hasFilterParams) {
    return {
      robots: {
        index: false,
        follow: false,
      },
      alternates: {
        canonical: "/shop",
      },
    };
  }

  return {
    alternates: {
      canonical: "/shop",
    },
  };
}

interface ShopPageProps {
  searchParams: {
    campus?: string;
    category?: string;
    condition?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
    q?: string;
    vendor?: string;
    sellerType?: string;
    page?: string;
  };
}

function getCategoryIcon(slug?: string, name?: string) {
  const s = (slug || "").toLowerCase();
  const n = (name || "").toLowerCase();
  if (s.includes("beauty") || n.includes("beauty") || s.includes("fragrance") || s.includes("care") || s.includes("grooming")) return Sparkles;
  if (s.includes("fashion") || n.includes("fashion") || s.includes("wear") || s.includes("apparel") || s.includes("shoe")) return Shirt;
  if (s.includes("electron") || n.includes("gadget") || s.includes("phone") || s.includes("laptop") || s.includes("tech")) return Laptop;
  if (s.includes("hostel") || n.includes("hostel") || s.includes("living") || s.includes("home") || s.includes("appliance")) return Home;
  if (s.includes("book") || n.includes("book") || s.includes("academic") || s.includes("textbook")) return BookOpen;
  if (s.includes("food") || n.includes("food") || s.includes("grocer")) return Utensils;
  if (s.includes("sport") || n.includes("sport") || s.includes("fit")) return Dumbbell;
  if (s.includes("service") || n.includes("service")) return Briefcase;
  return Tag;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const { campus, category, condition, minPrice, maxPrice, sort, q, vendor, sellerType } = searchParams;
  const currentPage = clampPage(searchParams.page);
  const rawQ = q?.trim() || "";

  const shouldShowTrending = !rawQ && !vendor;

  const [productResult, categories, campuses, vendors, trendingProducts, cms, activeAds] = await Promise.all([
    queryPaginatedProducts({
      campus,
      category,
      condition,
      minPrice,
      maxPrice,
      sort,
      q: rawQ,
      vendor,
      sellerType,
      page: currentPage,
      limit: DEFAULT_PAGE_SIZE,
    }),
    getCachedCategories(),
    getCachedCampuses(),
    getCachedShopSidebarVendors(),
    shouldShowTrending
      ? getCachedTrendingProducts(campus, category, 10)
      : Promise.resolve([]),
    getCachedSiteCms(),
    getActiveAdsForPlacement({ campusSlug: campus || "all", limit: 4 }).catch(() => []),
  ]);

  const showShopHero = isCmsFlagEnabled(cms.shop_show_hero, true);
  const showShopTrending = isCmsFlagEnabled(cms.shop_show_trending, true);
  const shopHeroSlides = parseShopHeroSlides(cms.shop_hero_slides_json);
  const shopTrendingTitle = cms.shop_trending_title || "Trending Campus Drops";
  const shopSearchPlaceholder =
    cms.shop_search_placeholder || "Search campus drops & goods...";

  const { products, total, totalPages, page } = productResult;

  const activeCampusName = campus
    ? campuses.find((c) => c.slug === campus)?.name
    : undefined;
  const activeCategoryName = category
    ? categories.find((c: any) => c.slug === category)?.name
    : undefined;
  const trendingSubtitle = activeCampusName && activeCategoryName
    ? `Most viewed, saved & ordered ${activeCategoryName.toLowerCase()} on ${activeCampusName} right now`
    : activeCampusName
    ? `Most viewed, saved & ordered drops on ${activeCampusName} right now`
    : activeCategoryName
    ? `Hot ${activeCategoryName.toLowerCase()} picks ranked by campus views, saves & orders`
    : "Ranked by live campus views, saves, orders & fresh drops right now";

  const buildShopHref = (overrides: Record<string, string | undefined>) => {
    const base: Record<string, string> = {};
    if (campus) base.campus = campus;
    if (category) base.category = category;
    if (condition) base.condition = condition;
    if (minPrice) base.minPrice = minPrice;
    if (maxPrice) base.maxPrice = maxPrice;
    if (sort) base.sort = sort;
    if (rawQ) base.q = rawQ;
    if (vendor) base.vendor = vendor;
    if (sellerType) base.sellerType = sellerType;
    Object.entries(overrides).forEach(([k, v]) => {
      if (!v) delete base[k];
      else base[k] = v;
    });
    const qs = new URLSearchParams(base).toString();
    return qs ? `/shop?${qs}` : "/shop";
  };

  const activeFiltersCount = [campus, category, condition, minPrice, maxPrice, q, vendor, sellerType].filter(
    Boolean
  ).length;

  const matchingVendors = rawQ
    ? vendors.filter(
        (v) =>
          v.storeName.toLowerCase().includes(rawQ.toLowerCase()) ||
          v.slug.toLowerCase().includes(rawQ.toLowerCase())
      )
    : [];

  const getCategoryCount = (cat: any) =>
    (cat._count?.products || 0) +
    (cat.children?.reduce((acc: number, ch: any) => acc + (ch._count?.products || 0), 0) || 0);

  return (
    <div className="bg-white min-h-screen">
      {/* 1. TOP HERO BANNER SLIDER (Matches Home Page Reference Banner on Desktop & Mobile) */}
      {showShopHero && (
        <section className="w-full border-b border-neutral-100">
          <ShopHeroBanner slides={shopHeroSlides} />
        </section>
      )}

      {/* Mobile Top Search Bar with Visible Back Button */}
      <div className="md:hidden px-4 pt-3 pb-1 bg-white flex items-center gap-2">
        <SmartBackButton
          fallbackUrl="/"
          fallbackLabel="Back"
          className="h-10 px-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 flex items-center gap-1 shrink-0 text-xs font-bold transition-colors shadow-2xs"
        />
        <div className="flex-1 min-w-0">
          <SearchBar
            defaultValue={rawQ}
            placeholder={shopSearchPlaceholder}
            size="sm"
            className="w-full shadow-xs"
          />
        </div>
      </div>

      {/* 2. HORIZONTAL CATEGORY PILL SLIDER & MOBILE FILTERS */}
      <div className="border-b border-neutral-200/80 bg-white/95 backdrop-blur-md sticky top-16 z-30 py-2.5 sm:py-3 shadow-xs transition-all">
        <div className="w-full px-4 sm:px-6 lg:px-8 space-y-2">
          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <Link prefetch={false}
              href="/shop"
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                !category
                  ? "bg-emerald-500 text-white shadow-xs"
                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80 hover:text-neutral-900"
              }`}
            >
              <span
                className={`hidden lg:inline-flex items-center justify-center shrink-0 ${
                  !category ? "text-white" : "text-emerald-700"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </span>
              <span>All Items ({total})</span>
            </Link>
            {categories.map((cat: any) => {
              const isSelected = category === cat.slug;
              const IconComponent = getCategoryIcon(cat.slug, cat.name);
              return (
                <Link
                  key={cat.id}
                  href={`/shop?category=${cat.slug}${campus ? `&campus=${campus}` : ""}`}
                  prefetch={false}
                  rel="nofollow"
                  className={`inline-flex items-center gap-1.5 pl-2 sm:pl-2.5 pr-3.5 py-1 sm:py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors shrink-0 ${
                    isSelected
                      ? "bg-emerald-500 text-white shadow-xs"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80 hover:text-neutral-900"
                  }`}
                >
                  {/* Image only on mobile & tablet screens */}
                  <div className="lg:hidden w-5 h-5 rounded-full overflow-hidden relative shrink-0 border border-white/60 flex items-center justify-center">
                    <Image
                      src={getCategoryImage(cat.slug)}
                      alt={cat.name}
                      fill
                      sizes="20px"
                      className="object-cover object-center"
                    />
                  </div>

                  {/* SVG Icon ONLY on large screens */}
                  <span
                    className={`hidden lg:inline-flex items-center justify-center shrink-0 ${
                      isSelected ? "text-white" : "text-emerald-700"
                    }`}
                  >
                    <IconComponent className="w-3.5 h-3.5" />
                  </span>

                  <span>{cat.name}</span>
                  <span className={`text-[10px] ${isSelected ? "text-emerald-100" : "text-neutral-400"}`}>
                    ({getCategoryCount(cat)})
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Mobile Quick Filters & Bottom Sheet Trigger (Campuses, Price, Condition, Sort, Vendors) */}
          <MobileShopFilters
            campuses={campuses}
            vendors={vendors}
            totalProductsCount={total}
          />
        </div>
      </div>

      {/* 3. MAIN CATALOG WITH SIDEBAR FILTERS (Reference Image 1 Layout) */}
      <div className="w-full max-w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="w-full max-w-full flex flex-col lg:flex-row items-stretch gap-6 lg:gap-8">
          {/* Left Sidebar Filter Panel (Fixed/Sticky on large screens while products scroll) */}
          <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0 lg:self-stretch relative">
            <div className="sticky top-32 z-20 max-h-[calc(100vh-9.5rem)] overflow-y-auto p-5 rounded-3xl border border-neutral-200/80 bg-white pr-2 pb-6 space-y-5 shadow-xs">
              {/* Filter Header */}
              <div className="flex items-center justify-between pb-3 border-b border-neutral-200/60">
                <span className="font-extrabold text-sm uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
                  Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                </span>
                {activeFiltersCount > 0 && (
                  <Link prefetch={false}
                    href="/shop"
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </Link>
                )}
              </div>

              {/* Campus Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  Campus Location
                </label>
                <div className="space-y-1 text-xs">
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(category ? { category } : {}),
                      ...(condition ? { condition } : {}),
                      ...(vendor ? { vendor } : {}),
                    }).toString()}`}
                    className={`flex items-center justify-between p-2 rounded-xl transition-colors ${
                      !campus
                        ? "bg-emerald-50 text-emerald-800 font-bold"
                        : "text-neutral-600 hover:bg-neutral-100"
                    }`}
                  >
                    <span>All Campuses</span>
                  </Link>
                  {campuses.map((c) => {
                    const isSelected = campus === c.slug;
                    return (
                      <Link prefetch={false}
                        key={c.id}
                        rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                          campus: c.slug,
                          ...(category ? { category } : {}),
                          ...(condition ? { condition } : {}),
                          ...(vendor ? { vendor } : {}),
                        }).toString()}`}
                        className={`flex items-center justify-between p-2 rounded-xl transition-colors ${
                          isSelected
                            ? "bg-emerald-50 text-emerald-800 font-bold"
                            : "text-neutral-600 hover:bg-neutral-100"
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Vendors / Student Stores Filter */}
              <div className="space-y-2 pt-2 border-t border-neutral-200/60">
                <label className="text-xs font-bold text-neutral-800 uppercase tracking-wider flex items-center justify-between">
                  <span>Student Vendors</span>
                  <span className="text-[10px] text-neutral-400 font-normal">({vendors.length})</span>
                </label>
                <div className="space-y-1 max-h-48 overflow-y-auto text-xs">
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      ...(condition ? { condition } : {}),
                      ...(minPrice ? { minPrice } : {}),
                      ...(maxPrice ? { maxPrice } : {}),
                      ...(sort ? { sort } : {}),
                    }).toString()}`}
                    className={`flex items-center justify-between p-2 rounded-xl transition-colors ${
                      !vendor
                        ? "bg-emerald-50 text-emerald-800 font-bold"
                        : "text-neutral-600 hover:bg-neutral-100"
                    }`}
                  >
                    <span>All Vendors</span>
                  </Link>
                  {vendors.map((v) => {
                    const isSelected = vendor === v.slug;
                    return (
                      <Link prefetch={false}
                        key={v.id}
                        rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                          ...(campus ? { campus } : {}),
                          ...(category ? { category } : {}),
                          ...(condition ? { condition } : {}),
                          ...(minPrice ? { minPrice } : {}),
                          ...(maxPrice ? { maxPrice } : {}),
                          ...(sort ? { sort } : {}),
                          vendor: v.slug,
                        }).toString()}`}
                        className={`flex items-center justify-between p-2 rounded-xl transition-colors ${
                          isSelected
                            ? "bg-emerald-50 text-emerald-800 font-bold"
                            : "text-neutral-600 hover:bg-neutral-100"
                        }`}
                      >
                        <div className="truncate pr-2">
                          <span className="block truncate font-medium">{v.storeName}</span>
                          <span className="text-[10px] text-neutral-400 block truncate">
                            {v.campus?.name.split(" ")[0]}
                          </span>
                        </div>
                        <span className="text-[10px] text-neutral-400 shrink-0 font-semibold bg-neutral-100 px-1.5 py-0.5 rounded-md">
                          {v._count.products}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Categories Filter */}
              <div className="space-y-2 pt-2 border-t border-neutral-200/60">
                <label className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  Categories
                </label>
                <div className="space-y-1 max-h-48 overflow-y-auto text-xs">
                  {categories.map((c: any) => {
                    const isSelected =
                      category === c.slug || c.children?.some((ch: any) => ch.slug === category);
                    return (
                      <div key={c.id} className="space-y-0.5">
                        <Link prefetch={false}
                          rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                            category: c.slug,
                            ...(campus ? { campus } : {}),
                            ...(vendor ? { vendor } : {}),
                            ...(condition ? { condition } : {}),
                          }).toString()}`}
                          className={`flex items-center justify-between p-2 rounded-xl transition-colors ${
                            category === c.slug
                              ? "bg-emerald-50 text-emerald-800 font-bold"
                              : isSelected
                              ? "text-emerald-800 font-semibold bg-emerald-50/50"
                              : "text-neutral-600 hover:bg-neutral-100"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-5 h-5 rounded-md overflow-hidden relative shrink-0 border border-neutral-200/80 flex items-center justify-center">
                              <Image
                                src={getCategoryImage(c.slug)}
                                alt={c.name}
                                fill
                                sizes="20px"
                                className="object-cover object-center"
                              />
                            </div>
                            <span className="truncate">{c.name}</span>
                          </div>
                          <span className="text-[10px] text-neutral-400 shrink-0 ml-1">
                            {getCategoryCount(c)}
                          </span>
                        </Link>

                        {isSelected && c.children && c.children.length > 0 && (
                          <div className="pl-3 ml-2 border-l-2 border-emerald-500/30 space-y-0.5 py-1">
                            {c.children.map((sub: any) => {
                              const isSubSelected = category === sub.slug;
                              return (
                                <Link prefetch={false}
                                  key={sub.id}
                                  rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                                    category: sub.slug,
                                    ...(campus ? { campus } : {}),
                                    ...(vendor ? { vendor } : {}),
                                    ...(condition ? { condition } : {}),
                                  }).toString()}`}
                                  className={`flex items-center justify-between px-2 py-1 rounded-lg text-[11px] transition-colors ${
                                    isSubSelected
                                      ? "bg-emerald-100/70 text-emerald-900 font-bold"
                                      : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                                  }`}
                                >
                                  <span>{sub.name}</span>
                                  <span className="text-[9px] text-neutral-400">
                                    {sub._count?.products || 0}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Seller Type Filter */}
              <div className="space-y-2 pt-2 border-t border-neutral-200/60">
                <label className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  Seller Type
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "All Sellers", value: "" },
                    { label: "Student Vendors", value: "student" },
                    { label: "Non-Student Vendors", value: "guest" },
                  ].map((st) => {
                    const isSelected = (sellerType || "") === st.value;
                    return (
                      <Link prefetch={false}
                        key={st.value}
                        rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                          ...(campus ? { campus } : {}),
                          ...(category ? { category } : {}),
                          ...(condition ? { condition } : {}),
                          ...(sort ? { sort } : {}),
                          ...(q ? { q } : {}),
                          ...(vendor ? { vendor } : {}),
                          ...(st.value ? { sellerType: st.value } : {}),
                        }).toString()}`}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                          isSelected
                            ? "bg-emerald-500 text-white font-bold shadow-xs"
                            : "bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100"
                        }`}
                      >
                        {st.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Condition Filter */}
              <div className="space-y-2 pt-2 border-t border-neutral-200/60">
                <label className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  Condition
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "New", value: "NEW" },
                    { label: "Like New", value: "USED_LIKE_NEW" },
                    { label: "Good", value: "USED_GOOD" },
                    { label: "Fair", value: "USED_FAIR" },
                  ].map((cond) => {
                    const isSelected = condition === cond.value;
                    return (
                      <Link prefetch={false}
                        key={cond.value}
                        rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                          ...(campus ? { campus } : {}),
                          ...(vendor ? { vendor } : {}),
                          ...(category ? { category } : {}),
                          condition: cond.value,
                        }).toString()}`}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                          isSelected
                            ? "bg-emerald-500 text-white font-bold shadow-xs"
                            : "bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100"
                        }`}
                      >
                        {cond.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Price Range */}
              <div className="space-y-2 pt-2 border-t border-neutral-200/60">
                <label className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  Price Filter (₦)
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      maxPrice: "10000",
                    }).toString()}`}
                    className="p-2 text-center rounded-xl bg-white border border-neutral-200 hover:bg-neutral-100"
                  >
                    Under ₦10k
                  </Link>
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      minPrice: "10000",
                      maxPrice: "30000",
                    }).toString()}`}
                    className="p-2 text-center rounded-xl bg-white border border-neutral-200 hover:bg-neutral-100"
                  >
                    ₦10k - ₦30k
                  </Link>
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      minPrice: "30000",
                      maxPrice: "100000",
                    }).toString()}`}
                    className="p-2 text-center rounded-xl bg-white border border-neutral-200 hover:bg-neutral-100"
                  >
                    ₦30k - ₦100k
                  </Link>
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      minPrice: "100000",
                    }).toString()}`}
                    className="p-2 text-center rounded-xl bg-white border border-neutral-200 hover:bg-neutral-100"
                  >
                    Over ₦100k
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Product Grid Area */}
          <main className="w-full max-w-full flex-1 min-w-0 space-y-6">
            {/* Header: Found count + Sorting dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900">
                  {rawQ
                    ? `Search results for "${rawQ}"`
                    : category
                    ? categories.find((c) => c.slug === category)?.name || "Category Items"
                    : "All Campus Items"}
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Found: <span className="font-bold text-neutral-800">{total}</span>{" "}
                  active listings
                  {campus && ` at ${campuses.find((c) => c.slug === campus)?.name || campus}`}
                </p>
              </div>

              {/* Sorting Bar */}
              <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
                <span className="text-neutral-500 font-medium hidden sm:inline">Sort by:</span>
                <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-full">
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      ...(condition ? { condition } : {}),
                      sort: "newest",
                    }).toString()}`}
                    className={`px-3 py-1.5 rounded-full font-semibold transition-colors ${
                      !sort || sort === "newest"
                        ? "bg-white text-neutral-900 shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900"
                    }`}
                  >
                    Newest
                  </Link>
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      ...(condition ? { condition } : {}),
                      sort: "price-asc",
                    }).toString()}`}
                    className={`px-3 py-1.5 rounded-full font-semibold transition-colors ${
                      sort === "price-asc"
                        ? "bg-white text-neutral-900 shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900"
                    }`}
                  >
                    Price Low-High
                  </Link>
                  <Link prefetch={false}
                    rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                      ...(campus ? { campus } : {}),
                      ...(category ? { category } : {}),
                      ...(condition ? { condition } : {}),
                      sort: "price-desc",
                    }).toString()}`}
                    className={`px-3 py-1.5 rounded-full font-semibold transition-colors ${
                      sort === "price-desc"
                        ? "bg-white text-neutral-900 shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900"
                    }`}
                  >
                    Price High-Low
                  </Link>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            {activeFiltersCount > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-xs text-neutral-400 font-medium">Active:</span>
                {campus && (
                  <Badge variant="campus" className="gap-1 py-1 px-2.5 text-[11px] sm:text-xs shrink-0 max-w-full">
                    <span className="truncate">Campus: {campuses.find((c) => c.slug === campus)?.slug.toUpperCase() || campus.toUpperCase()}</span>
                    <Link prefetch={false}
                      rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                        ...(category ? { category } : {}),
                        ...(condition ? { condition } : {}),
                        ...(vendor ? { vendor } : {}),
                      }).toString()}`}
                      className="shrink-0"
                    >
                      <X className="w-3 h-3 hover:text-rose-600" />
                    </Link>
                  </Badge>
                )}
                {vendor && (
                  <Badge variant="secondary" className="gap-1 py-1 px-2.5 text-[11px] sm:text-xs font-bold shrink-0 max-w-full">
                    <span className="truncate max-w-[150px] sm:max-w-[200px]">Vendor: {vendors.find((v) => v.slug === vendor)?.storeName || vendor}</span>
                    <Link prefetch={false}
                      rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                        ...(campus ? { campus } : {}),
                        ...(category ? { category } : {}),
                        ...(condition ? { condition } : {}),
                      }).toString()}`}
                      className="shrink-0"
                    >
                      <X className="w-3 h-3 hover:text-rose-600" />
                    </Link>
                  </Badge>
                )}
                {category && (
                  <Badge variant="secondary" className="gap-1 py-1 px-2.5 text-[11px] sm:text-xs shrink-0 max-w-full">
                    <span className="truncate max-w-[150px] sm:max-w-[200px]">
                      Category: {
                        categories.find((c: any) => c.slug === category)?.name ||
                        categories.flatMap((c: any) => c.children || []).find((sub: any) => sub.slug === category)?.name ||
                        category
                      }
                    </span>
                    <Link prefetch={false}
                      rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                        ...(campus ? { campus } : {}),
                        ...(condition ? { condition } : {}),
                        ...(vendor ? { vendor } : {}),
                      }).toString()}`}
                      className="shrink-0"
                    >
                      <X className="w-3 h-3 hover:text-rose-600" />
                    </Link>
                  </Badge>
                )}
                {condition && (
                  <Badge variant="secondary" className="gap-1 py-1 px-2.5 text-[11px] sm:text-xs shrink-0 max-w-full">
                    <span className="truncate">Condition: {condition}</span>
                    <Link prefetch={false}
                      rel="nofollow"
                    href={`/shop?${new URLSearchParams({
                        ...(campus ? { campus } : {}),
                        ...(category ? { category } : {}),
                        ...(vendor ? { vendor } : {}),
                      }).toString()}`}
                      className="shrink-0"
                    >
                      <X className="w-3 h-3 hover:text-rose-600" />
                    </Link>
                  </Badge>
                )}
                <Link prefetch={false}
                  href="/shop"
                  className="text-xs font-semibold text-rose-600 hover:underline ml-2"
                >
                  Clear all filters
                </Link>
              </div>
            )}

            {/* Live Sponsored Ads (Flat-Rate, CPC, CPM) */}
            {activeAds.length > 0 && <SponsoredAdSlots ads={activeAds} />}

            {/* Matching Vendors Banner when query matches a store */}
            {matchingVendors.length > 0 && (
              <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/40 to-white border border-emerald-200/90 shadow-2xs space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  <ShoppingBag className="w-4 h-4 text-emerald-600" />
                  <span>Matching Vendor Store{matchingVendors.length > 1 ? "s" : ""} ({matchingVendors.length})</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {matchingVendors.map((v) => (
                    <Link prefetch={false}
                      key={v.id}
                      href={`/store/${v.slug}`}
                      className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200/90 hover:border-emerald-500 hover:shadow-xs transition-all group"
                    >
                      <div className="w-7 h-7 rounded-full bg-neutral-900 text-white flex items-center justify-center text-xs font-black uppercase shrink-0">
                        {v.storeName ? v.storeName[0] : "V"}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold text-neutral-900 group-hover:text-emerald-700 transition-colors truncate max-w-[160px] sm:max-w-[200px]">
                          {v.storeName}
                        </span>
                        {v.campus && (
                          <span className="text-[10px] text-neutral-500 truncate">
                            {v.campus.name}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform shrink-0 ml-1">
                        Visit Store
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Horizontal Scrollable Row for Trending Campus Drops */}
            {showShopTrending && shouldShowTrending && trendingProducts.length >= 3 && (
              <HorizontalProductRow
                title={`⚡ ${shopTrendingTitle.replace(/^⚡\s*/, "")}`}
                subtitle={trendingSubtitle}
                products={trendingProducts}
              />
            )}

            {/* Product Grid (Matching Reference Image 1) */}
            {products.length === 0 ? (
              <div className="py-20 text-center rounded-3xl border border-dashed border-neutral-200 bg-neutral-50/50 p-8 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">
                  🔍
                </div>
                <h3 className="text-lg font-bold text-neutral-800">
                  {rawQ ? `No products found matching "${rawQ}"` : "No products match your filters"}
                </h3>
                <p className="text-sm text-neutral-500 max-w-md mx-auto">
                  {rawQ
                    ? "Try checking your spelling, using more generic keywords (e.g. 'shoes', 'iphone', 'textbook'), or clearing your search."
                    : "Try broadening your search, resetting active filters, or switching campus locations."}
                </p>
                <Link prefetch={false} href="/shop">
                  <Button variant="default" size="sm" className="mt-2 rounded-full">
                    {rawQ ? "Clear Search & View All" : "Reset All Filters"}
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="w-full max-w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 sm:gap-3.5">
                  {products.map((product: any) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="pt-8 flex items-center justify-center gap-2">
                    {page > 1 && (
                      <Link href={buildShopHref({ page: String(page - 1) })} prefetch={false} rel="nofollow">
                        <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
                          &larr; Previous
                        </Button>
                      </Link>
                    )}
                    <span className="px-3 py-1.5 text-xs font-semibold text-neutral-600">
                      Page {page} of {totalPages} ({total} items)
                    </span>
                    {page < totalPages && (
                      <Link href={buildShopHref({ page: String(page + 1) })} prefetch={false} rel="nofollow">
                        <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
                          Next &rarr;
                        </Button>
                      </Link>
                    )}
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Push Notification Opt-In Modal (Non-intrusive popup for buyers) */}
      <DeviceNotificationPrompt mode="user" variant="popup" />
    </div>
  );
}
