import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isMockDataMode } from "@/config/data-mode";
import {
  getMockAnnouncement,
  getMockCampuses,
  getMockCampusesPageData,
  getMockCategories,
  getMockCmsPageBySlug,
  getMockHomepageData,
  getMockProductBySlug,
  getMockPublishedCustomPages,
  getMockRelatedProducts,
  getMockShopSidebarVendors,
  getMockSiteCms,
  getMockSiteLiveStats,
  getMockSiteLogo,
  getMockStorefrontData,
  getMockTrendingProducts,
  getMockVendorBySlug,
  getMockVendorsPageData,
  queryMockPaginatedProducts,
} from "@/lib/mock-data/provider";
import { getEffectiveProductPrice } from "@/lib/promotions";
import { computeTrendingScore, rankAndDiversifyTrending } from "@/lib/trending";
import {
  DEFAULT_SITE_LOGO_URL,
  SITE_LOGO_SETTING_KEY,
  resolveSiteLogoUrl,
} from "@/lib/branding";
import {
  ALL_CMS_SETTING_KEYS,
  DEFAULT_SITE_CMS,
  SYSTEM_CMS_SLUGS,
  mergeSiteCms,
  type FooterCustomPageLink,
  type SiteCmsConfig,
} from "@/lib/cms";
import {
  DEFAULT_PAGE_SIZE,
  PRODUCT_CARD_SELECT,
  PRODUCT_DETAIL_SELECT,
  VENDOR_CARD_SELECT,
  VENDOR_PUBLIC_SELECT,
  clampLimit,
  clampPage,
} from "./selects";

/**
 * Shared cached & bounded data-access layer for public marketplace queries.
 * Uses Next.js `unstable_cache` (short TTL) + `React.cache` per-request deduplication
 * so crawlers, repeated mounts, and metadata+page renders don't hammer Postgres.
 */

let promotionsTableMissing = false;

async function attachPromotions<T extends { id: string }>(
  products: T[],
  statuses: Array<"ACTIVE" | "SCHEDULED"> = ["ACTIVE"]
): Promise<(T & { promotions: any[] })[]> {
  if (products.length === 0 || promotionsTableMissing) {
    return products.map((p) => ({ ...p, promotions: [] }));
  }

  try {
    const ids = products.map((p) => p.id);
    const promos = await prisma.promotion.findMany({
      where: {
        productId: { in: ids },
        status: { in: statuses },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        productId: true,
        label: true,
        discountType: true,
        discountValue: true,
        promoPrice: true,
        startAt: true,
        endAt: true,
        status: true,
      },
    });

    const promoMap = new Map<string, any[]>();
    for (const promo of promos) {
      const list = promoMap.get(promo.productId) || [];
      list.push(promo);
      promoMap.set(promo.productId, list);
    }

    return products.map((p) => ({
      ...p,
      promotions: promoMap.get(p.id) || [],
    }));
  } catch (err: any) {
    if (err?.code === "P2021") {
      // Production DB may not have the Promotion table migrated yet.
      promotionsTableMissing = true;
      return products.map((p) => ({ ...p, promotions: [] }));
    }
    throw err;
  }
}

const getCachedSiteCmsLive = unstable_cache(
  async (): Promise<SiteCmsConfig> => {
    try {
      const settings = await prisma.siteSetting.findMany({
        where: {
          key: { in: ALL_CMS_SETTING_KEYS as string[] },
        },
        select: { key: true, value: true },
      });
      const raw: Record<string, string> = {};
      settings.forEach((s) => {
        raw[s.key] = s.value;
      });
      return mergeSiteCms(raw);
    } catch {
      return { ...DEFAULT_SITE_CMS };
    }
  },
  ["site-cms-all"],
  { revalidate: 120, tags: ["site-settings"] }
);

export async function getCachedSiteCms(): Promise<SiteCmsConfig> {
  if (isMockDataMode()) return getMockSiteCms();
  return getCachedSiteCmsLive();
}

const getCachedCmsPageBySlugLive = unstable_cache(
  async (slug: string) => {
    const cleanSlug = slug.toLowerCase().trim();
    if (!cleanSlug) return null;
    try {
      const page = await prisma.page.findUnique({
        where: { slug: cleanSlug },
        select: {
          id: true,
          title: true,
          slug: true,
          content: true,
          isPublished: true,
          metaTitle: true,
          metaDescription: true,
          updatedAt: true,
        },
      });
      if (!page || !page.isPublished) return null;
      return {
        ...page,
        updatedAt: page.updatedAt.toISOString(),
      };
    } catch {
      return null;
    }
  },
  ["cms-page-by-slug"],
  { revalidate: 120, tags: ["cms-pages"] }
);

export async function getCachedCmsPageBySlug(slug: string) {
  if (isMockDataMode()) return getMockCmsPageBySlug(slug);
  return getCachedCmsPageBySlugLive(slug);
}

const getCachedPublishedCustomPagesLive = unstable_cache(
  async (): Promise<FooterCustomPageLink[]> => {
    try {
      const pages = await prisma.page.findMany({
        where: { isPublished: true },
        orderBy: { title: "asc" },
        select: { title: true, slug: true },
        take: 20,
      });
      return pages.filter((p) => !SYSTEM_CMS_SLUGS.has(p.slug));
    } catch {
      return [];
    }
  },
  ["cms-published-custom-pages"],
  { revalidate: 120, tags: ["cms-pages"] }
);

export async function getCachedPublishedCustomPages(): Promise<FooterCustomPageLink[]> {
  if (isMockDataMode()) return getMockPublishedCustomPages();
  return getCachedPublishedCustomPagesLive();
}

const getCachedSiteLiveStatsLive = unstable_cache(
  async () => {
    try {
      const [campuses, users, vendors, products, orders] = await Promise.all([
        prisma.campus.count({ where: { isActive: true } }),
        prisma.user.count(),
        prisma.vendorProfile.count({ where: { status: "APPROVED" } }),
        prisma.product.count({ where: { status: "PUBLISHED" } }),
        prisma.order.count(),
      ]);
      return { campuses, users, vendors, products, orders };
    } catch {
      return { campuses: 3, users: 200, vendors: 50, products: 500, orders: 1200 };
    }
  },
  ["site-live-stats"],
  { revalidate: 300, tags: ["campuses", "vendors", "products"] }
);

export async function getCachedSiteLiveStats() {
  if (isMockDataMode()) return getMockSiteLiveStats();
  return getCachedSiteLiveStatsLive();
}

const getCachedAnnouncementLive = unstable_cache(
  async (): Promise<string> => {
    const fallback = DEFAULT_SITE_CMS.announcement_bar;
    try {
      const setting = await prisma.siteSetting.findUnique({
        where: { key: "announcement_bar" },
        select: { value: true },
      });
      return setting?.value?.trim() || fallback;
    } catch {
      return fallback;
    }
  },
  ["announcement-bar"],
  { revalidate: 300, tags: ["site-settings"] }
);

export async function getCachedAnnouncement(): Promise<string> {
  if (isMockDataMode()) return getMockAnnouncement();
  return getCachedAnnouncementLive();
}

const getCachedSiteLogoLive = unstable_cache(
  async (): Promise<string> => {
    try {
      const setting = await prisma.siteSetting.findUnique({
        where: { key: SITE_LOGO_SETTING_KEY },
        select: { value: true },
      });
      return resolveSiteLogoUrl(setting?.value);
    } catch {
      return DEFAULT_SITE_LOGO_URL;
    }
  },
  ["site-logo"],
  { revalidate: 300, tags: ["site-settings"] }
);

export async function getCachedSiteLogo(): Promise<string> {
  if (isMockDataMode()) return getMockSiteLogo();
  return getCachedSiteLogoLive();
}

const getCachedCategoriesLive = unstable_cache(
  async () => {
    return prisma.category.findMany({
      where: { parentId: null, isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 30,
      select: {
        id: true,
        name: true,
        slug: true,
        icon: true,
        sortOrder: true,
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            _count: {
              select: {
                products: { where: { status: "PUBLISHED" } },
              },
            },
          },
        },
        _count: {
          select: {
            products: { where: { status: "PUBLISHED" } },
          },
        },
      },
    });
  },
  ["public-categories"],
  { revalidate: 300, tags: ["categories", "products"] }
);

export async function getCachedCategories() {
  if (isMockDataMode()) return getMockCategories();
  return getCachedCategoriesLive();
}

const getCachedCampusesLive = unstable_cache(
  async () => {
    return prisma.campus.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        state: true,
        settings: {
          select: {
            id: true,
            guestVendorsEnabled: true,
            guestVendorCap: true,
          },
        },
        safeMeetupPoints: {
          where: { active: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        _count: {
          select: {
            vendors: {
              where: {
                sellerType: "guest",
                status: "APPROVED",
              },
            },
          },
        },
      },
    });
  },
  ["public-campuses"],
  { revalidate: 300, tags: ["campuses"] }
);

export async function getCachedCampuses() {
  if (isMockDataMode()) return getMockCampuses();
  return getCachedCampusesLive();
}

const getCachedHomepageDataLive = unstable_cache(
  async () => {
    try {
      const [categories, campuses, newArrivalsRaw, featuredRaw, vendors, siteSettings, totalProductCount] =
        await Promise.all([
          prisma.category.findMany({
            where: { parentId: null, isActive: true },
            take: 8,
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              name: true,
              slug: true,
              children: {
                select: {
                  _count: {
                    select: {
                      products: { where: { status: "PUBLISHED" } },
                    },
                  },
                },
              },
              _count: {
                select: {
                  products: { where: { status: "PUBLISHED" } },
                },
              },
            },
          }),
          prisma.campus.findMany({
            where: { isActive: true },
            take: 20,
            select: { id: true, name: true, slug: true, city: true },
          }),
          prisma.product.findMany({
            where: { status: "PUBLISHED" },
            take: 8,
            orderBy: { createdAt: "desc" },
            select: PRODUCT_CARD_SELECT,
          }),
          prisma.product.findMany({
            where: { status: "PUBLISHED", isFeatured: true },
            take: 6,
            orderBy: { createdAt: "desc" },
            select: PRODUCT_CARD_SELECT,
          }),
          prisma.vendorProfile.findMany({
            where: { status: "APPROVED" },
            take: 6,
            orderBy: { createdAt: "desc" },
            select: VENDOR_CARD_SELECT,
          }),
          prisma.siteSetting.findMany({
            where: {
              key: {
                in: ALL_CMS_SETTING_KEYS as string[],
              },
            },
            select: { key: true, value: true },
          }),
          prisma.product.count({ where: { status: "PUBLISHED" } }),
        ]);

      const [newArrivalsWithPromos, featuredWithPromos] = await Promise.all([
        attachPromotions(newArrivalsRaw, ["ACTIVE"]),
        attachPromotions(featuredRaw, ["ACTIVE"]),
      ]);

      const now = new Date();
      const formatWithPromo = (list: any[]) =>
        list.map((p) => {
          const info = getEffectiveProductPrice(p, now);
          return {
            ...p,
            effectivePrice: info.effectivePrice,
            promo: info.activePromo,
            activePromo: info.activePromo,
          };
        });

      const rawSettings: Record<string, string> = {};
      siteSettings.forEach((s) => {
        rawSettings[s.key] = s.value;
      });
      const cmsSettings = mergeSiteCms(rawSettings);

      return {
        categories,
        campuses,
        newArrivals: formatWithPromo(newArrivalsWithPromos),
        featuredProducts: formatWithPromo(featuredWithPromos),
        vendors,
        cmsSettings,
        totalProductCount,
      };
    } catch (error) {
      console.error("Error loading homepage data:", error);
      return {
        categories: [],
        campuses: [],
        newArrivals: [],
        featuredProducts: [],
        vendors: [],
        cmsSettings: { ...DEFAULT_SITE_CMS },
        totalProductCount: 0,
      };
    }
  },
  ["homepage-data"],
  { revalidate: 60, tags: ["products", "categories", "campuses", "vendors", "site-settings"] }
);

export async function getCachedHomepageData() {
  if (isMockDataMode()) return getMockHomepageData();
  return getCachedHomepageDataLive();
}

export interface ShopFilterInput {
  q?: string | null;
  category?: string | null;
  campus?: string | null;
  condition?: string | null;
  minPrice?: string | null;
  maxPrice?: string | null;
  sort?: string | null;
  vendor?: string | null;
  sellerType?: string | null;
  page?: number;
  limit?: number;
  offset?: number;
}

export async function queryPaginatedProducts(input: ShopFilterInput) {
  if (isMockDataMode()) return queryMockPaginatedProducts(input);
  const limit = clampLimit(input.limit, DEFAULT_PAGE_SIZE);
  const page = clampPage(input.page);
  const skip = input.offset !== undefined ? Math.max(0, input.offset) : (page - 1) * limit;

  const where: any = {
    status: "PUBLISHED",
  };

  if (input.category) {
    const matchedCategory = await prisma.category.findUnique({
      where: { slug: input.category },
      select: {
        slug: true,
        children: { select: { slug: true } },
      },
    });

    if (matchedCategory && matchedCategory.children.length > 0) {
      where.category = {
        slug: { in: [matchedCategory.slug, ...matchedCategory.children.map((c) => c.slug)] },
      };
    } else {
      where.category = { slug: input.category };
    }
  }

  if (input.campus) {
    where.vendor = {
      campus: { slug: input.campus },
    };
  }

  if (input.vendor) {
    where.vendor = {
      ...(where.vendor || {}),
      slug: input.vendor,
    };
  }

  if (input.sellerType && (input.sellerType === "student" || input.sellerType === "guest")) {
    where.vendor = {
      ...(where.vendor || {}),
      sellerType: input.sellerType,
    };
  }

  if (input.condition) {
    where.condition = input.condition;
  }

  if (input.minPrice || input.maxPrice) {
    where.price = {};
    if (input.minPrice) where.price.gte = parseFloat(input.minPrice);
    if (input.maxPrice) where.price.lte = parseFloat(input.maxPrice);
  }

  const rawQ = input.q?.trim() || "";
  if (rawQ) {
    where.OR = [
      { title: { contains: rawQ, mode: "insensitive" } },
      { description: { contains: rawQ, mode: "insensitive" } },
      { tags: { contains: rawQ, mode: "insensitive" } },
      { category: { name: { contains: rawQ, mode: "insensitive" } } },
      { vendor: { storeName: { contains: rawQ, mode: "insensitive" } } },
      { vendor: { slug: { contains: rawQ, mode: "insensitive" } } },
      { vendor: { user: { fullName: { contains: rawQ, mode: "insensitive" } } } },
    ];
  }

  let orderBy: any = { createdAt: "desc" };
  if (input.sort === "price-asc") orderBy = { price: "asc" };
  if (input.sort === "price-desc") orderBy = { price: "desc" };
  if (input.sort === "popular") orderBy = { viewsCount: "desc" };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      take: limit,
      skip,
      select: PRODUCT_CARD_SELECT,
    }),
    prisma.product.count({ where }),
  ]);

  const productsWithPromos = await attachPromotions(products, ["ACTIVE"]);
  const now = new Date();
  const formatted = productsWithPromos.map((prod: any) => {
    const priceInfo = getEffectiveProductPrice(prod, now);
    return {
      ...prod,
      price: priceInfo.effectivePrice,
      originalPrice: priceInfo.originalPrice,
      comparePrice: priceInfo.comparePrice,
      effectivePrice: priceInfo.effectivePrice,
      promo: priceInfo.activePromo,
      activePromo: priceInfo.activePromo,
    };
  });

  return {
    products: formatted,
    total,
    limit,
    offset: skip,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Cached Trending Campus Drops query.
 * Pulls a bounded candidate pool of published, in-stock products (top viewed,
 * newest drops, and admin-featured), enriches them with 14-day order volume,
 * wishlist saves, and active promotions, scores them with recency decay, and
 * enforces a per-vendor cap (max 2 items/vendor) for feed diversity.
 */
const getCachedTrendingProductsLive = unstable_cache(
  async (campusSlug?: string, categorySlug?: string, limit = 10) => {
    try {
      const safeLimit = clampLimit(limit, 10, 16);
      const where: any = {
        status: "PUBLISHED",
        stock: { gt: 0 },
        vendor: {
          status: "APPROVED",
          ...(campusSlug ? { campus: { slug: campusSlug } } : {}),
        },
      };

      if (categorySlug) {
        const matchedCategory = await prisma.category.findUnique({
          where: { slug: categorySlug },
          select: {
            slug: true,
            children: { select: { slug: true } },
          },
        });

        if (matchedCategory && matchedCategory.children.length > 0) {
          where.category = {
            slug: {
              in: [
                matchedCategory.slug,
                ...matchedCategory.children.map((c) => c.slug),
              ],
            },
          };
        } else {
          where.category = { slug: categorySlug };
        }
      }

      const candidateSelect = {
        ...PRODUCT_CARD_SELECT,
        viewsCount: true,
      };

      // Fetch bounded candidate pools in parallel (top viewed + freshest + featured)
      const [mostViewed, newestDrops, featuredDrops] = await Promise.all([
        prisma.product.findMany({
          where,
          orderBy: [{ viewsCount: "desc" }, { createdAt: "desc" }],
          take: 28,
          select: candidateSelect,
        }),
        prisma.product.findMany({
          where,
          orderBy: { createdAt: "desc" },
          take: 20,
          select: candidateSelect,
        }),
        prisma.product.findMany({
          where: { ...where, isFeatured: true },
          orderBy: [{ viewsCount: "desc" }, { createdAt: "desc" }],
          take: 12,
          select: candidateSelect,
        }),
      ]);

      // Deduplicate candidates by product ID
      const candidateMap = new Map<string, any>();
      for (const p of [...mostViewed, ...newestDrops, ...featuredDrops]) {
        if (!candidateMap.has(p.id)) {
          candidateMap.set(p.id, p);
        }
      }

      const candidates = Array.from(candidateMap.values());
      if (candidates.length === 0) {
        return [];
      }

      const candidateIds = candidates.map((c) => c.id);
      const now = new Date();
      const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

      // Fetch engagement aggregates & active promos strictly for the candidate IDs
      const [recentOrderGroups, recentFavGroups, totalFavGroups, withPromos] =
        await Promise.all([
          prisma.orderItem.groupBy({
            by: ["productId"],
            where: {
              productId: { in: candidateIds },
              createdAt: { gte: fourteenDaysAgo },
              order: { status: { not: "CANCELLED" } },
            },
            _count: { _all: true },
          }),
          prisma.favorite.groupBy({
            by: ["productId"],
            where: {
              productId: { in: candidateIds },
              createdAt: { gte: fourteenDaysAgo },
            },
            _count: { _all: true },
          }),
          prisma.favorite.groupBy({
            by: ["productId"],
            where: {
              productId: { in: candidateIds },
            },
            _count: { _all: true },
          }),
          attachPromotions(candidates, ["ACTIVE"]),
        ]);

      const recentOrdersMap = new Map(
        recentOrderGroups.map((g) => [g.productId, g._count._all])
      );
      const recentFavsMap = new Map(
        recentFavGroups.map((g) => [g.productId, g._count._all])
      );
      const totalFavsMap = new Map(
        totalFavGroups.map((g) => [g.productId, g._count._all])
      );

      const scored = withPromos.map((prod: any) => {
        const priceInfo = getEffectiveProductPrice(prod, now);
        const trendingScore = computeTrendingScore(
          {
            viewsCount: prod.viewsCount || 0,
            recentOrdersCount: recentOrdersMap.get(prod.id) || 0,
            recentFavoritesCount: recentFavsMap.get(prod.id) || 0,
            totalFavoritesCount: totalFavsMap.get(prod.id) || 0,
            reviewCount: prod.reviewCount || 0,
            avgRating: prod.avgRating || 0,
            hasActivePromo: Boolean(priceInfo.activePromo),
            price: priceInfo.effectivePrice,
            comparePrice: priceInfo.comparePrice,
            isFeatured: Boolean(prod.isFeatured),
            isTrustedSeller: Boolean(prod.vendor?.isTrustedSeller),
            hasImage: Array.isArray(prod.images) && prod.images.length > 0,
            createdAt: prod.createdAt,
          },
          now
        );

        return {
          ...prod,
          price: priceInfo.effectivePrice,
          originalPrice: priceInfo.originalPrice,
          comparePrice: priceInfo.comparePrice,
          effectivePrice: priceInfo.effectivePrice,
          promo: priceInfo.activePromo,
          activePromo: priceInfo.activePromo,
          trendingScore,
        };
      });

      return rankAndDiversifyTrending(scored, safeLimit, 2);
    } catch (error) {
      console.error("Error computing trending products:", error);
      return [];
    }
  },
  ["trending-campus-drops"],
  { revalidate: 180, tags: ["products", "orders", "promotions"] }
);

export async function getCachedTrendingProducts(
  campusSlug?: string,
  categorySlug?: string,
  limit = 10
) {
  if (isMockDataMode()) {
    return getMockTrendingProducts(campusSlug, categorySlug, limit);
  }
  return getCachedTrendingProductsLive(campusSlug, categorySlug, limit);
}

const getCachedShopSidebarVendorsLive = unstable_cache(
  async () => {
    return prisma.vendorProfile.findMany({
      where: { status: "APPROVED" },
      take: 40,
      orderBy: { storeName: "asc" },
      select: {
        id: true,
        storeName: true,
        slug: true,
        campus: { select: { name: true, slug: true } },
        _count: { select: { products: true } },
      },
    });
  },
  ["shop-sidebar-vendors"],
  { revalidate: 120, tags: ["vendors"] }
);

export async function getCachedShopSidebarVendors() {
  if (isMockDataMode()) return getMockShopSidebarVendors();
  return getCachedShopSidebarVendorsLive();
}

const getCachedVendorsPageDataLive = unstable_cache(
  async (campusSlug?: string, page = 1, limit = 18) => {
    const safeLimit = clampLimit(limit, 18);
    const safePage = clampPage(page);
    const where: any = { status: "APPROVED" };
    if (campusSlug) {
      where.campus = { slug: campusSlug };
    }

    const [vendors, totalVendors, campuses] = await Promise.all([
      prisma.vendorProfile.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: safeLimit,
        skip: (safePage - 1) * safeLimit,
        select: VENDOR_CARD_SELECT,
      }),
      prisma.vendorProfile.count({ where }),
      prisma.campus.findMany({
        where: { isActive: true },
        take: 30,
        select: { id: true, name: true, slug: true },
      }),
    ]);

    return {
      vendors,
      totalVendors,
      totalPages: Math.max(1, Math.ceil(totalVendors / safeLimit)),
      page: safePage,
      campuses,
    };
  },
  ["vendors-directory"],
  { revalidate: 120, tags: ["vendors", "campuses"] }
);

export async function getCachedVendorsPageData(
  campusSlug?: string,
  page = 1,
  limit = 18
) {
  if (isMockDataMode()) {
    return getMockVendorsPageData(campusSlug, page, limit);
  }
  return getCachedVendorsPageDataLive(campusSlug, page, limit);
}

const getCachedCampusesPageDataLive = unstable_cache(
  async () => {
    return prisma.campus.findMany({
      where: { isActive: true },
      take: 30,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        vendors: {
          where: { status: "APPROVED" },
          select: {
            id: true,
            _count: { select: { products: true } },
          },
        },
      },
    });
  },
  ["campuses-directory"],
  { revalidate: 300, tags: ["campuses", "vendors"] }
);

export async function getCachedCampusesPageData() {
  if (isMockDataMode()) return getMockCampusesPageData();
  return getCachedCampusesPageDataLive();
}

/**
 * Per-request deduplicated lookup for `/product/[slug]` (`generateMetadata` + page).
 * Matches by canonical `slug` first, falling back to `id` so legacy/email links
 * using `/product/<id>` resolve cleanly instead of 404ing.
 */
export const getProductBySlug = cache(async (rawSlugOrId: string) => {
  if (isMockDataMode()) return getMockProductBySlug(rawSlugOrId);
  let slugOrId = rawSlugOrId;
  try {
    slugOrId = decodeURIComponent(rawSlugOrId);
  } catch {
    // keep raw value if malformed encoding
  }

  let product = await prisma.product.findUnique({
    where: { slug: slugOrId },
    select: PRODUCT_DETAIL_SELECT,
  });

  if (!product) {
    product = await prisma.product.findUnique({
      where: { id: slugOrId },
      select: PRODUCT_DETAIL_SELECT,
    });
  }

  if (!product) return null;
  const [withPromos] = await attachPromotions([product], ["ACTIVE", "SCHEDULED"]);
  return withPromos;
});

const getCachedRelatedProductsLive = unstable_cache(
  async (categoryId: string, excludeProductId: string) => {
    const related = await prisma.product.findMany({
      where: {
        categoryId,
        id: { not: excludeProductId },
        status: "PUBLISHED",
      },
      take: 4,
      orderBy: { createdAt: "desc" },
      select: PRODUCT_CARD_SELECT,
    });
    return attachPromotions(related, ["ACTIVE"]);
  },
  ["related-products"],
  { revalidate: 120, tags: ["products"] }
);

export async function getCachedRelatedProducts(
  categoryId: string,
  excludeProductId: string
) {
  if (isMockDataMode()) {
    return getMockRelatedProducts(categoryId, excludeProductId);
  }
  return getCachedRelatedProductsLive(categoryId, excludeProductId);
}

/**
 * Per-request deduplicated lookup for `/store/[slug]` (`generateMetadata` + page).
 */
export const getVendorBySlug = cache(async (slug: string) => {
  if (isMockDataMode()) return getMockVendorBySlug(slug);
  return prisma.vendorProfile.findUnique({
    where: { slug },
    select: VENDOR_PUBLIC_SELECT,
  });
});

export async function getStorefrontData(vendorId: string, includeNonPublished: boolean, page = 1) {
  if (isMockDataMode()) {
    return getMockStorefrontData(vendorId, includeNonPublished, page);
  }
  const limit = clampLimit(16, 16);
  const safePage = clampPage(page);
  const productWhere = {
    vendorId,
    ...(includeNonPublished ? { status: { not: "HIDDEN" as const } } : { status: "PUBLISHED" as const }),
  };

  const [products, totalProducts, completedOrdersCount, recentReviews] = await Promise.all([
    prisma.product.findMany({
      where: productWhere,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: (safePage - 1) * limit,
      select: PRODUCT_CARD_SELECT,
    }),
    prisma.product.count({ where: productWhere }),
    prisma.order.count({
      where: {
        vendorId,
        status: { in: ["CONFIRMED", "DELIVERED"] },
      },
    }),
    prisma.productReview.findMany({
      where: {
        sellerId: vendorId,
        status: "PUBLISHED",
      },
      take: 4,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        product: { select: { title: true, slug: true } },
        buyer: { select: { fullName: true } },
      },
    }),
  ]);

  const productsWithPromos = await attachPromotions(products, ["ACTIVE"]);

  return {
    products: productsWithPromos,
    totalProducts,
    totalPages: Math.max(1, Math.ceil(totalProducts / limit)),
    page: safePage,
    completedOrdersCount,
    recentReviews,
  };
}
