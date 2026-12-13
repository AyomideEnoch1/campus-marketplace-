import fs from "fs";
import path from "path";
import { unstable_noStore as noStore } from "next/cache";
import {
  DEFAULT_SITE_LOGO_URL,
} from "@/lib/branding";
import {
  DEFAULT_SITE_CMS,
  type FooterCustomPageLink,
  type SiteCmsConfig,
} from "@/lib/cms";
import { clampLimit, clampPage, DEFAULT_PAGE_SIZE } from "@/lib/db/selects";
import { getEffectiveProductPrice } from "@/lib/promotions-calc";
import { computeTrendingScore, rankAndDiversifyTrending } from "@/lib/trending";
import type { AdminOverviewPayload } from "@/lib/analytics-db";

export class MockDataError extends Error {
  constructor(
    public readonly file: string,
    message: string
  ) {
    super(`[MockDataError:${file}] ${message}`);
    this.name = "MockDataError";
  }
}

const MOCK_DATA_DIR = path.join(process.cwd(), "src", "mock-data");

function bypassNextCache(): void {
  try {
    noStore();
  } catch {
    // Safe no-op when executed outside a Next.js request context (e.g. CLI test scripts)
  }
}

function loadMockJson<T>(
  filename: string,
  expectedType: "array" | "object"
): T {
  bypassNextCache();
  const fullPath = path.join(MOCK_DATA_DIR, filename);

  let raw: string;
  try {
    raw = fs.readFileSync(fullPath, "utf-8");
  } catch (err: any) {
    throw new MockDataError(
      filename,
      `Missing or unreadable mock data file at "${fullPath}": ${err?.message || String(err)}`
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err: any) {
    throw new MockDataError(
      filename,
      `Malformed JSON syntax: ${err?.message || String(err)}`
    );
  }

  if (expectedType === "array" && !Array.isArray(parsed)) {
    throw new MockDataError(
      filename,
      `Expected a JSON array at root, received ${typeof parsed}.`
    );
  }

  if (
    expectedType === "object" &&
    (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
  ) {
    throw new MockDataError(
      filename,
      `Expected a JSON object at root, received ${Array.isArray(parsed) ? "array" : typeof parsed}.`
    );
  }

  return parsed as T;
}

// ---------------------------------------------------------------------------
// Internal Mock Record Interfaces
// ---------------------------------------------------------------------------

interface MockCampus {
  id: string;
  name: string;
  slug: string;
  city: string;
  state?: string | null;
  isActive: boolean;
  settings?: {
    id: string;
    guestVendorsEnabled: boolean;
    guestVendorCap: number;
  } | null;
  safeMeetupPoints?: Array<{
    id: string;
    campusId: string;
    name: string;
    description?: string | null;
    active: boolean;
  }>;
}

interface MockCategoryNode {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  parentId?: string | null;
  sortOrder: number;
  isActive: boolean;
  children?: MockCategoryNode[];
}

interface MockUser {
  id: string;
  email: string;
  role: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  campusId?: string | null;
  emailVerified?: string | null;
  createdAt: string;
}

interface MockVendor {
  id: string;
  userId: string;
  campusId: string;
  storeName: string;
  slug: string;
  storeDescription?: string | null;
  logo?: string | null;
  banner?: string | null;
  layout: string;
  brandColor?: string | null;
  whatsapp: string;
  faculty?: string | null;
  department?: string | null;
  sellerType: string;
  verificationTier: number;
  businessName?: string | null;
  businessCategory?: string | null;
  businessAddress?: string | null;
  isRegisteredBusiness: boolean;
  isTrustedSeller: boolean;
  payoutDelayHours: number;
  status: string;
  accessState: string;
  accessExpiresAt?: string | null;
  sellerAvgRating: number;
  sellerReviewCount: number;
  communicationAvg: number;
  punctualityAvg: number;
  behaviorAvg: number;
  completedOrdersCount?: number;
  createdAt: string;
}

interface MockProduct {
  id: string;
  vendorId: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  comparePrice?: number | null;
  stock: number;
  condition: string;
  status: string;
  model3dUrl?: string | null;
  videoUrl?: string | null;
  tags?: string | null;
  viewsCount: number;
  isFeatured: boolean;
  reviewCount: number;
  avgRating: number;
  createdAt: string;
  images: Array<{
    id: string;
    url: string;
    position: number;
    altText?: string | null;
  }>;
  variants: Array<{
    id: string;
    name: string;
    value: string;
    priceAdjustment: number;
    stock: number;
    sku?: string | null;
  }>;
  promotions: Array<{
    id: string;
    productId: string;
    label?: string | null;
    discountType: string;
    discountValue: number;
    promoPrice: number;
    startAt: string;
    endAt: string;
    status: string;
  }>;
}

interface MockReview {
  id: string;
  orderItemId: string;
  productId: string;
  buyerId: string;
  sellerId: string;
  rating: number;
  comment?: string | null;
  tags?: string | null;
  photoPaths?: string | null;
  status: string;
  helpfulCount: number;
  createdAt: string;
  reply?: {
    id: string;
    body: string;
    createdAt: string;
  } | null;
}

interface MockOrder {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryMethod: string;
  vendorId: string;
  meetupPointId?: string | null;
  status: string;
  escrow_status: string;
  escrow_mode: string;
  subtotal: number;
  commission: number;
  seller_amount: number;
  totalAmount: number;
  tx_ref?: string | null;
  notes?: string | null;
  paid_at?: string | null;
  delivered_at?: string | null;
  confirmed_at?: string | null;
  dispute_deadline?: string | null;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    variantDetails?: string | null;
  }>;
}

interface MockNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

interface MockConversation {
  id: string;
  buyerId: string;
  vendorId: string;
  productId?: string | null;
  lastMessage?: string | null;
  lastMessageAt: string;
  createdAt: string;
}

interface MockMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

interface MockDashboardData {
  siteStats: {
    campuses: number;
    users: number;
    vendors: number;
    products: number;
    orders: number;
  };
  vendorDashboard: {
    vendorId: string;
    totalViews: number;
    totalOrders: number;
  };
  adminOverview: {
    kpis: AdminOverviewPayload["kpis"];
    dailySeries: AdminOverviewPayload["analytics"]["dailySeries"];
    traffic: AdminOverviewPayload["traffic"];
  };
}

// ---------------------------------------------------------------------------
// Hydration Helpers
// ---------------------------------------------------------------------------

function loadDataset() {
  const campuses = loadMockJson<MockCampus[]>("campuses.json", "array");
  const categories = loadMockJson<MockCategoryNode[]>("categories.json", "array");
  const users = loadMockJson<MockUser[]>("users.json", "array");
  const vendors = loadMockJson<MockVendor[]>("vendors.json", "array");
  const products = loadMockJson<MockProduct[]>("products.json", "array");

  const campusMap = new Map(campuses.map((c) => [c.id, c]));
  const userMap = new Map(users.map((u) => [u.id, u]));
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));

  const flatCategoryMap = new Map<string, MockCategoryNode>();
  for (const cat of categories) {
    flatCategoryMap.set(cat.id, cat);
    for (const child of cat.children || []) {
      flatCategoryMap.set(child.id, child);
    }
  }

  return {
    campuses,
    categories,
    users,
    vendors,
    products,
    campusMap,
    userMap,
    vendorMap,
    flatCategoryMap,
  };
}

function hydrateVendorPublic(
  vendor: MockVendor,
  campusMap: Map<string, MockCampus>
) {
  const campus = campusMap.get(vendor.campusId);
  return {
    id: vendor.id,
    userId: vendor.userId,
    campusId: vendor.campusId,
    storeName: vendor.storeName,
    slug: vendor.slug,
    storeDescription: vendor.storeDescription ?? null,
    logo: vendor.logo ?? null,
    banner: vendor.banner ?? null,
    layout: vendor.layout || "grid",
    brandColor: vendor.brandColor || "#0F172A",
    whatsapp: vendor.whatsapp,
    faculty: vendor.faculty ?? null,
    department: vendor.department ?? null,
    sellerType: vendor.sellerType || "student",
    verificationTier: vendor.verificationTier ?? 1,
    businessName: vendor.businessName ?? null,
    businessCategory: vendor.businessCategory ?? null,
    isRegisteredBusiness: Boolean(vendor.isRegisteredBusiness),
    isTrustedSeller: Boolean(vendor.isTrustedSeller),
    status: vendor.status,
    sellerAvgRating: vendor.sellerAvgRating ?? 0,
    sellerReviewCount: vendor.sellerReviewCount ?? 0,
    communicationAvg: vendor.communicationAvg ?? 0,
    punctualityAvg: vendor.punctualityAvg ?? 0,
    behaviorAvg: vendor.behaviorAvg ?? 0,
    createdAt: vendor.createdAt,
    campus: campus
      ? {
          id: campus.id,
          name: campus.name,
          slug: campus.slug,
          city: campus.city,
        }
      : {
          id: vendor.campusId,
          name: "Campus",
          slug: "campus",
          city: "Nigeria",
        },
  };
}

function hydrateProductCard(
  product: MockProduct,
  vendorMap: Map<string, MockVendor>,
  campusMap: Map<string, MockCampus>,
  flatCategoryMap: Map<string, MockCategoryNode>,
  now: Date
) {
  const vendor = vendorMap.get(product.vendorId);
  const campus = vendor ? campusMap.get(vendor.campusId) : undefined;
  const cat = flatCategoryMap.get(product.categoryId);
  const activePromos = (product.promotions || []).filter(
    (p) => p.status === "ACTIVE"
  );
  const priceInfo = getEffectiveProductPrice(
    {
      price: product.price,
      comparePrice: product.comparePrice ?? null,
      promotions: activePromos,
    },
    now
  );

  return {
    id: product.id,
    title: product.title,
    slug: product.slug,
    price: priceInfo.effectivePrice,
    originalPrice: priceInfo.originalPrice,
    comparePrice: priceInfo.comparePrice,
    effectivePrice: priceInfo.effectivePrice,
    promo: priceInfo.activePromo,
    activePromo: priceInfo.activePromo,
    promotions: activePromos,
    stock: product.stock,
    condition: product.condition,
    status: product.status,
    isFeatured: product.isFeatured,
    reviewCount: product.reviewCount,
    avgRating: product.avgRating,
    viewsCount: product.viewsCount,
    createdAt: product.createdAt,
    images: [...(product.images || [])].sort((a, b) => a.position - b.position).slice(0, 4),
    category: cat
      ? { id: cat.id, name: cat.name, slug: cat.slug }
      : { id: product.categoryId, name: "General", slug: "general" },
    vendor: vendor
      ? {
          id: vendor.id,
          storeName: vendor.storeName,
          slug: vendor.slug,
          whatsapp: vendor.whatsapp,
          sellerType: vendor.sellerType,
          verificationTier: vendor.verificationTier,
          isTrustedSeller: vendor.isTrustedSeller,
          isRegisteredBusiness: vendor.isRegisteredBusiness,
          campus: campus
            ? { id: campus.id, name: campus.name, slug: campus.slug }
            : { id: vendor.campusId, name: "Campus", slug: "campus" },
        }
      : {
          id: product.vendorId,
          storeName: "Campus Store",
          slug: "campus-store",
          whatsapp: "+2348000000000",
          sellerType: "student",
          verificationTier: 1,
          isTrustedSeller: false,
          isRegisteredBusiness: false,
          campus: { id: "campus-unilag", name: "UNILAG", slug: "university-of-lagos" },
        },
  };
}

// ---------------------------------------------------------------------------
// Public Catalog & Discovery Mock Providers (mirrors src/lib/db/queries.ts)
// ---------------------------------------------------------------------------

export async function getMockSiteCms(): Promise<SiteCmsConfig> {
  bypassNextCache();
  return { ...DEFAULT_SITE_CMS };
}

export async function getMockCmsPageBySlug(_slug: string) {
  bypassNextCache();
  return null;
}

export async function getMockPublishedCustomPages(): Promise<FooterCustomPageLink[]> {
  bypassNextCache();
  return [];
}

export async function getMockSiteLiveStats() {
  const dashboard = loadMockJson<MockDashboardData>("dashboard.json", "object");
  return dashboard.siteStats;
}

export async function getMockAnnouncement(): Promise<string> {
  bypassNextCache();
  return `${DEFAULT_SITE_CMS.announcement_bar} (Mock Data Mode)`;
}

export async function getMockSiteLogo(): Promise<string> {
  bypassNextCache();
  return DEFAULT_SITE_LOGO_URL;
}

export async function getMockCategories() {
  const { categories, products } = loadDataset();
  const published = products.filter((p) => p.status === "PUBLISHED");

  return categories
    .filter((c) => !c.parentId && c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon ?? null,
      sortOrder: cat.sortOrder,
      children: (cat.children || [])
        .filter((child) => child.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((child) => ({
          id: child.id,
          name: child.name,
          slug: child.slug,
          _count: {
            products: published.filter((p) => p.categoryId === child.id).length,
          },
        })),
      _count: {
        products: published.filter((p) => p.categoryId === cat.id).length,
      },
    }));
}

export async function getMockCampuses() {
  const { campuses, vendors } = loadDataset();
  return campuses
    .filter((c) => c.isActive)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      city: c.city,
      state: c.state ?? null,
      settings: c.settings ?? null,
      safeMeetupPoints: (c.safeMeetupPoints || [])
        .filter((m) => m.active)
        .map((m) => ({
          id: m.id,
          name: m.name,
          description: m.description ?? null,
        })),
      _count: {
        vendors: vendors.filter(
          (v) =>
            v.campusId === c.id &&
            v.sellerType === "guest" &&
            v.status === "APPROVED"
        ).length,
      },
    }));
}

export async function getMockHomepageData() {
  const {
    campuses,
    categories,
    vendors,
    products,
    campusMap,
    vendorMap,
    flatCategoryMap,
  } = loadDataset();

  const now = new Date();
  const published = products
    .filter((p) => p.status === "PUBLISHED")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const newArrivals = published
    .slice(0, 8)
    .map((p) =>
      hydrateProductCard(p, vendorMap, campusMap, flatCategoryMap, now)
    );

  const featuredProducts = published
    .filter((p) => p.isFeatured)
    .slice(0, 6)
    .map((p) =>
      hydrateProductCard(p, vendorMap, campusMap, flatCategoryMap, now)
    );

  const homepageCategories = categories
    .filter((c) => !c.parentId && c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, 8)
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      children: (cat.children || []).map((child) => ({
        _count: {
          products: published.filter((p) => p.categoryId === child.id).length,
        },
      })),
      _count: {
        products: published.filter((p) => p.categoryId === cat.id).length,
      },
    }));

  const homepageCampuses = campuses
    .filter((c) => c.isActive)
    .slice(0, 20)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      city: c.city,
    }));

  const approvedVendors = vendors
    .filter((v) => v.status === "APPROVED")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 6)
    .map((v) => {
      const campus = campusMap.get(v.campusId);
      return {
        id: v.id,
        storeName: v.storeName,
        slug: v.slug,
        storeDescription: v.storeDescription ?? null,
        logo: v.logo ?? null,
        banner: v.banner ?? null,
        layout: v.layout,
        brandColor: v.brandColor ?? "#0F172A",
        whatsapp: v.whatsapp,
        faculty: v.faculty ?? null,
        sellerType: v.sellerType,
        isTrustedSeller: v.isTrustedSeller,
        isRegisteredBusiness: v.isRegisteredBusiness,
        campus: campus
          ? { id: campus.id, name: campus.name, slug: campus.slug }
          : { id: v.campusId, name: "Campus", slug: "campus" },
        _count: {
          products: products.filter((p) => p.vendorId === v.id).length,
        },
      };
    });

  return {
    categories: homepageCategories,
    campuses: homepageCampuses,
    newArrivals,
    featuredProducts,
    vendors: approvedVendors,
    cmsSettings: { ...DEFAULT_SITE_CMS },
    totalProductCount: published.length,
  };
}

export async function queryMockPaginatedProducts(input: {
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
}) {
  const {
    categories,
    products,
    campusMap,
    userMap,
    vendorMap,
    flatCategoryMap,
  } = loadDataset();

  const limit = clampLimit(input.limit, DEFAULT_PAGE_SIZE);
  const page = clampPage(input.page);
  const skip =
    input.offset !== undefined
      ? Math.max(0, input.offset)
      : (page - 1) * limit;

  let allowedCategorySlugs: Set<string> | null = null;
  if (input.category) {
    const matched = categories.find((c) => c.slug === input.category);
    if (matched && matched.children && matched.children.length > 0) {
      allowedCategorySlugs = new Set([
        matched.slug,
        ...matched.children.map((c) => c.slug),
      ]);
    } else {
      allowedCategorySlugs = new Set([input.category]);
    }
  }

  const rawQ = input.q?.trim().toLowerCase() || "";
  const minPrice = input.minPrice ? parseFloat(input.minPrice) : null;
  const maxPrice = input.maxPrice ? parseFloat(input.maxPrice) : null;

  const filtered = products.filter((p) => {
    if (p.status !== "PUBLISHED") return false;

    const cat = flatCategoryMap.get(p.categoryId);
    if (allowedCategorySlugs && (!cat || !allowedCategorySlugs.has(cat.slug))) {
      return false;
    }

    const vendor = vendorMap.get(p.vendorId);
    const campus = vendor ? campusMap.get(vendor.campusId) : undefined;

    if (input.campus && campus?.slug !== input.campus) {
      return false;
    }
    if (input.vendor && vendor?.slug !== input.vendor) {
      return false;
    }
    if (
      input.sellerType &&
      (input.sellerType === "student" || input.sellerType === "guest") &&
      vendor?.sellerType !== input.sellerType
    ) {
      return false;
    }
    if (input.condition && p.condition !== input.condition) {
      return false;
    }
    if (minPrice !== null && Number.isFinite(minPrice) && p.price < minPrice) {
      return false;
    }
    if (maxPrice !== null && Number.isFinite(maxPrice) && p.price > maxPrice) {
      return false;
    }

    if (rawQ) {
      const sellerUser = vendor ? userMap.get(vendor.userId) : undefined;
      const haystack = [
        p.title,
        p.description,
        p.tags || "",
        cat?.name || "",
        vendor?.storeName || "",
        vendor?.slug || "",
        sellerUser?.fullName || "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(rawQ)) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (input.sort === "price-asc") return a.price - b.price;
    if (input.sort === "price-desc") return b.price - a.price;
    if (input.sort === "popular") return b.viewsCount - a.viewsCount;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const now = new Date();
  const paged = sorted
    .slice(skip, skip + limit)
    .map((p) =>
      hydrateProductCard(p, vendorMap, campusMap, flatCategoryMap, now)
    );

  return {
    products: paged,
    total: sorted.length,
    limit,
    offset: skip,
    page,
    totalPages: Math.max(1, Math.ceil(sorted.length / limit)),
  };
}

export async function getMockTrendingProducts(
  campusSlug?: string,
  categorySlug?: string,
  limit = 10
) {
  const { categories, products, campusMap, vendorMap, flatCategoryMap } =
    loadDataset();
  const safeLimit = clampLimit(limit, 10, 16);

  let allowedCategorySlugs: Set<string> | null = null;
  if (categorySlug) {
    const matched = categories.find((c) => c.slug === categorySlug);
    if (matched && matched.children && matched.children.length > 0) {
      allowedCategorySlugs = new Set([
        matched.slug,
        ...matched.children.map((c) => c.slug),
      ]);
    } else {
      allowedCategorySlugs = new Set([categorySlug]);
    }
  }

  const now = new Date();
  const candidates = products.filter((p) => {
    if (p.status !== "PUBLISHED" || p.stock <= 0) return false;
    const vendor = vendorMap.get(p.vendorId);
    if (!vendor || vendor.status !== "APPROVED") return false;
    if (campusSlug) {
      const campus = campusMap.get(vendor.campusId);
      if (!campus || campus.slug !== campusSlug) return false;
    }
    if (allowedCategorySlugs) {
      const cat = flatCategoryMap.get(p.categoryId);
      if (!cat || !allowedCategorySlugs.has(cat.slug)) return false;
    }
    return true;
  });

  const scored = candidates.map((p) => {
    const card = hydrateProductCard(p, vendorMap, campusMap, flatCategoryMap, now);
    const trendingScore = computeTrendingScore(
      {
        viewsCount: p.viewsCount || 0,
        recentOrdersCount: 1,
        recentFavoritesCount: 2,
        totalFavoritesCount: 3,
        reviewCount: p.reviewCount || 0,
        avgRating: p.avgRating || 0,
        hasActivePromo: Boolean(card.activePromo),
        price: card.effectivePrice,
        comparePrice: card.comparePrice,
        isFeatured: Boolean(p.isFeatured),
        isTrustedSeller: Boolean(card.vendor?.isTrustedSeller),
        hasImage: Array.isArray(p.images) && p.images.length > 0,
        createdAt: p.createdAt,
      },
      now
    );

    return {
      ...card,
      trendingScore,
    };
  });

  return rankAndDiversifyTrending(scored, safeLimit, 2);
}

export async function getMockShopSidebarVendors() {
  const { vendors, products, campusMap } = loadDataset();
  return vendors
    .filter((v) => v.status === "APPROVED")
    .sort((a, b) => a.storeName.localeCompare(b.storeName))
    .slice(0, 40)
    .map((v) => {
      const campus = campusMap.get(v.campusId);
      return {
        id: v.id,
        storeName: v.storeName,
        slug: v.slug,
        campus: campus
          ? { name: campus.name, slug: campus.slug }
          : { name: "Campus", slug: "campus" },
        _count: {
          products: products.filter((p) => p.vendorId === v.id).length,
        },
      };
    });
}

export async function getMockVendorsPageData(
  campusSlug?: string,
  page = 1,
  limit = 18
) {
  const { campuses, vendors, products, campusMap } = loadDataset();
  const safeLimit = clampLimit(limit, 18);
  const safePage = clampPage(page);

  const approved = vendors.filter((v) => {
    if (v.status !== "APPROVED") return false;
    if (campusSlug) {
      const campus = campusMap.get(v.campusId);
      return campus?.slug === campusSlug;
    }
    return true;
  });

  const paged = approved
    .slice((safePage - 1) * safeLimit, safePage * safeLimit)
    .map((v) => {
      const campus = campusMap.get(v.campusId);
      return {
        id: v.id,
        storeName: v.storeName,
        slug: v.slug,
        storeDescription: v.storeDescription ?? null,
        logo: v.logo ?? null,
        banner: v.banner ?? null,
        layout: v.layout,
        brandColor: v.brandColor ?? "#0F172A",
        whatsapp: v.whatsapp,
        faculty: v.faculty ?? null,
        sellerType: v.sellerType,
        isTrustedSeller: v.isTrustedSeller,
        isRegisteredBusiness: v.isRegisteredBusiness,
        campus: campus
          ? { id: campus.id, name: campus.name, slug: campus.slug }
          : { id: v.campusId, name: "Campus", slug: "campus" },
        _count: {
          products: products.filter((p) => p.vendorId === v.id).length,
        },
      };
    });

  return {
    vendors: paged,
    totalVendors: approved.length,
    totalPages: Math.max(1, Math.ceil(approved.length / safeLimit)),
    page: safePage,
    campuses: campuses
      .filter((c) => c.isActive)
      .map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
  };
}

export async function getMockCampusesPageData() {
  const { campuses, vendors, products } = loadDataset();
  return campuses
    .filter((c) => c.isActive)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      city: c.city,
      vendors: vendors
        .filter((v) => v.campusId === c.id && v.status === "APPROVED")
        .map((v) => ({
          id: v.id,
          _count: {
            products: products.filter((p) => p.vendorId === v.id).length,
          },
        })),
    }));
}

export async function getMockProductBySlug(rawSlugOrId: string) {
  const { products, vendorMap, campusMap, flatCategoryMap } = loadDataset();
  let slugOrId = rawSlugOrId;
  try {
    slugOrId = decodeURIComponent(rawSlugOrId);
  } catch {
    // keep raw value
  }

  const product = products.find(
    (p) => p.slug === slugOrId || p.id === slugOrId
  );
  if (!product) return null;

  const vendor = vendorMap.get(product.vendorId);
  const cat = flatCategoryMap.get(product.categoryId);

  return {
    id: product.id,
    vendorId: product.vendorId,
    categoryId: product.categoryId,
    title: product.title,
    slug: product.slug,
    description: product.description,
    price: product.price,
    comparePrice: product.comparePrice ?? null,
    stock: product.stock,
    condition: product.condition,
    status: product.status,
    model3dUrl: product.model3dUrl ?? null,
    videoUrl: product.videoUrl ?? null,
    tags: product.tags ?? null,
    viewsCount: product.viewsCount,
    isFeatured: product.isFeatured,
    reviewCount: product.reviewCount,
    avgRating: product.avgRating,
    createdAt: product.createdAt,
    images: [...(product.images || [])].sort((a, b) => a.position - b.position),
    category: cat
      ? { id: cat.id, name: cat.name, slug: cat.slug }
      : { id: product.categoryId, name: "General", slug: "general" },
    variants: product.variants || [],
    vendor: vendor
      ? hydrateVendorPublic(vendor, campusMap)
      : hydrateVendorPublic(
          {
            id: product.vendorId,
            userId: "mock-user-vendor-1",
            campusId: "campus-unilag",
            storeName: "Campus Store",
            slug: "campus-store",
            layout: "grid",
            whatsapp: "+2348000000000",
            sellerType: "student",
            verificationTier: 1,
            isRegisteredBusiness: false,
            isTrustedSeller: false,
            payoutDelayHours: 48,
            status: "APPROVED",
            accessState: "ACTIVE_PAID",
            sellerAvgRating: 0,
            sellerReviewCount: 0,
            communicationAvg: 0,
            punctualityAvg: 0,
            behaviorAvg: 0,
            createdAt: product.createdAt,
          },
          campusMap
        ),
    promotions: (product.promotions || []).filter(
      (p) => p.status === "ACTIVE" || p.status === "SCHEDULED"
    ),
  };
}

export async function getMockRelatedProducts(
  categoryId: string,
  excludeProductId: string
) {
  const { products, vendorMap, campusMap, flatCategoryMap } = loadDataset();
  const now = new Date();

  return products
    .filter(
      (p) =>
        p.categoryId === categoryId &&
        p.id !== excludeProductId &&
        p.status === "PUBLISHED"
    )
    .slice(0, 4)
    .map((p) =>
      hydrateProductCard(p, vendorMap, campusMap, flatCategoryMap, now)
    );
}

export async function getMockVendorBySlug(slug: string) {
  const { vendors, campusMap } = loadDataset();
  const vendor = vendors.find((v) => v.slug === slug);
  if (!vendor) return null;
  return hydrateVendorPublic(vendor, campusMap);
}

export async function getMockStorefrontData(
  vendorId: string,
  includeNonPublished: boolean,
  page = 1
) {
  const { products, vendorMap, campusMap, flatCategoryMap, userMap } =
    loadDataset();
  const reviews = loadMockJson<MockReview[]>("reviews.json", "array");
  const orders = loadMockJson<MockOrder[]>("orders.json", "array");

  const limit = clampLimit(16, 16);
  const safePage = clampPage(page);

  const vendorProducts = products
    .filter((p) => {
      if (p.vendorId !== vendorId) return false;
      if (includeNonPublished) return p.status !== "HIDDEN";
      return p.status === "PUBLISHED";
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const now = new Date();
  const pagedProducts = vendorProducts
    .slice((safePage - 1) * limit, safePage * limit)
    .map((p) =>
      hydrateProductCard(p, vendorMap, campusMap, flatCategoryMap, now)
    );

  const productMap = new Map(products.map((p) => [p.id, p]));
  const recentReviews = reviews
    .filter((r) => r.sellerId === vendorId && r.status === "PUBLISHED")
    .slice(0, 4)
    .map((r) => {
      const prod = productMap.get(r.productId);
      const buyer = userMap.get(r.buyerId);
      return {
        id: r.id,
        rating: r.rating,
        comment: r.comment ?? null,
        createdAt: r.createdAt,
        product: {
          title: prod?.title || "Campus Listing",
          slug: prod?.slug || "campus-listing",
        },
        buyer: {
          fullName: buyer?.fullName || "Student Buyer",
        },
      };
    });

  const vendorObj = vendorMap.get(vendorId);
  const completedOrdersCount =
    vendorObj?.completedOrdersCount ??
    orders.filter(
      (o) =>
        o.vendorId === vendorId &&
        (o.status === "CONFIRMED" || o.status === "DELIVERED")
    ).length;

  return {
    products: pagedProducts,
    totalProducts: vendorProducts.length,
    totalPages: Math.max(1, Math.ceil(vendorProducts.length / limit)),
    page: safePage,
    completedOrdersCount,
    recentReviews,
  };
}

// ---------------------------------------------------------------------------
// Reviews, Safe Meetup Points, Orders, Wishlist, Notifications, Chat & Dashboards
// ---------------------------------------------------------------------------

export async function getMockMeetupPoints(
  vendorId?: string | null,
  campusId?: string | null
) {
  const { campuses, vendors, campusMap } = loadDataset();
  let targetCampusId = campusId || null;
  let vendorData: any = null;

  if (vendorId) {
    const vendor = vendors.find(
      (v) => v.id === vendorId || v.slug === vendorId
    );
    if (vendor) {
      const campus = campusMap.get(vendor.campusId);
      vendorData = {
        id: vendor.id,
        sellerType: vendor.sellerType,
        verificationTier: vendor.verificationTier,
        isTrustedSeller: vendor.isTrustedSeller,
        isRegisteredBusiness: vendor.isRegisteredBusiness,
        storeName: vendor.storeName,
        campusId: vendor.campusId,
        campus: campus
          ? { id: campus.id, name: campus.name, city: campus.city }
          : null,
      };
      targetCampusId = vendor.campusId;
    }
  }

  const targetCampus = targetCampusId
    ? campuses.find((c) => c.id === targetCampusId)
    : undefined;
  const meetupPoints = (targetCampus?.safeMeetupPoints || []).filter(
    (m) => m.active
  );

  return {
    vendor: vendorData,
    meetupPoints,
  };
}

export async function getMockProductReviews(
  productId: string,
  filters: {
    rating?: string | null;
    withPhotos?: boolean;
    sort?: string | null;
    page?: number;
    limit?: number;
  } = {}
) {
  const { vendors, userMap } = loadDataset();
  const allReviews = loadMockJson<MockReview[]>("reviews.json", "array");
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));

  const publishedForProduct = allReviews.filter(
    (r) => r.productId === productId && r.status === "PUBLISHED"
  );

  const breakdown: Record<string, number> = {
    "5": 0,
    "4": 0,
    "3": 0,
    "2": 0,
    "1": 0,
  };
  let weightedSum = 0;
  for (const r of publishedForProduct) {
    const key = String(r.rating);
    if (breakdown[key] !== undefined) breakdown[key] += 1;
    weightedSum += r.rating;
  }
  const totalCount = publishedForProduct.length;
  const avgRating =
    totalCount > 0 ? Number((weightedSum / totalCount).toFixed(1)) : 0;

  let filtered = publishedForProduct;
  if (
    filters.rating &&
    ["1", "2", "3", "4", "5"].includes(filters.rating)
  ) {
    filtered = filtered.filter((r) => r.rating === Number(filters.rating));
  }
  if (filters.withPhotos) {
    filtered = filtered.filter((r) => {
      try {
        const photos = r.photoPaths ? JSON.parse(r.photoPaths) : [];
        return Array.isArray(photos) && photos.length > 0;
      } catch {
        return false;
      }
    });
  }

  const sorted = [...filtered].sort((a, b) => {
    if (filters.sort === "helpful") return b.helpfulCount - a.helpfulCount;
    if (filters.sort === "highest") return b.rating - a.rating;
    if (filters.sort === "lowest") return a.rating - b.rating;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const page = clampPage(filters.page);
  const limit = clampLimit(filters.limit, 15, 24);
  const paged = sorted.slice((page - 1) * limit, page * limit);

  const formattedReviews = paged.map((r) => {
    const buyer = userMap.get(r.buyerId);
    let displayName = "Student Buyer";
    if (buyer?.fullName) {
      const parts = buyer.fullName.trim().split(" ");
      displayName =
        parts.length > 1
          ? `${parts[0]} ${parts[parts.length - 1][0]}.`
          : parts[0];
    }

    let parsedTags: string[] = [];
    try {
      if (r.tags) parsedTags = JSON.parse(r.tags);
    } catch {}

    let parsedPhotos: string[] = [];
    try {
      if (r.photoPaths) parsedPhotos = JSON.parse(r.photoPaths);
    } catch {}

    const seller = vendorMap.get(r.sellerId);
    return {
      id: r.id,
      rating: r.rating,
      comment: r.comment ?? null,
      tags: parsedTags,
      photos: parsedPhotos,
      helpfulCount: r.helpfulCount,
      hasVotedHelpful: false,
      createdAt: r.createdAt,
      displayName,
      isVerifiedPurchase: true,
      isAuthor: false,
      canEdit: false,
      reply: r.reply
        ? {
            id: r.reply.id,
            body: r.reply.body,
            createdAt: r.reply.createdAt,
            storeName: seller?.storeName || "Campus Store",
            storeLogo: seller?.logo ?? null,
          }
        : null,
    };
  });

  return {
    reviews: formattedReviews,
    totalCount,
    avgRating,
    breakdown,
    page,
    limit,
    eligibleOrderItemId: null,
    hasUserReviewed: false,
    userExistingReview: null,
  };
}

export async function getMockBuyerOrders() {
  const { campuses, vendors, products, campusMap, vendorMap } = loadDataset();
  const orders = loadMockJson<MockOrder[]>("orders.json", "array");
  const reviews = loadMockJson<MockReview[]>("reviews.json", "array");

  const productMap = new Map(products.map((p) => [p.id, p]));
  const reviewByOrderItem = new Map(reviews.map((r) => [r.orderItemId, r]));
  const meetupMap = new Map<string, { id: string; name: string; description: string | null }>();
  for (const c of campuses) {
    for (const m of c.safeMeetupPoints || []) {
      meetupMap.set(m.id, {
        id: m.id,
        name: m.name,
        description: m.description ?? null,
      });
    }
  }

  return orders.map((o) => {
    const vendor = vendorMap.get(o.vendorId);
    const campus = vendor ? campusMap.get(vendor.campusId) : undefined;
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      totalAmount: o.totalAmount,
      status: o.status,
      deliveryMethod: o.deliveryMethod,
      deliveryAddress: o.deliveryAddress,
      notes: o.notes ?? null,
      paid_at: o.paid_at ?? null,
      escrow_status: o.escrow_status,
      escrow_mode: o.escrow_mode,
      tx_ref: o.tx_ref ?? null,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      meetupPoint: o.meetupPointId ? meetupMap.get(o.meetupPointId) || null : null,
      vendor: {
        id: vendor?.id || o.vendorId,
        storeName: vendor?.storeName || "Campus Store",
        slug: vendor?.slug || "campus-store",
        whatsapp: vendor?.whatsapp || null,
        sellerType: vendor?.sellerType || "student",
        isTrustedSeller: Boolean(vendor?.isTrustedSeller),
        isRegisteredBusiness: Boolean(vendor?.isRegisteredBusiness),
        campus: campus ? { name: campus.name, city: campus.city } : null,
      },
      items: o.items.map((item) => {
        const prod = productMap.get(item.productId);
        const rev = reviewByOrderItem.get(item.id);
        return {
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          product: {
            id: prod?.id || item.productId,
            title: prod?.title || "Campus Listing",
            slug: prod?.slug || "campus-listing",
            images: prod?.images?.slice(0, 1).map((img) => ({ url: img.url })) || [],
          },
          review: rev
            ? { id: rev.id, rating: rev.rating, status: rev.status }
            : null,
        };
      }),
    };
  });
}

export async function getMockWishlistItems() {
  const { products, vendorMap, campusMap, flatCategoryMap } = loadDataset();
  return products
    .filter((p) => p.status === "PUBLISHED" && p.isFeatured)
    .slice(0, 4)
    .map((p) => {
      const vendor = vendorMap.get(p.vendorId);
      const campus = vendor ? campusMap.get(vendor.campusId) : undefined;
      const cat = flatCategoryMap.get(p.categoryId);
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        comparePrice: p.comparePrice ?? null,
        image: p.images?.[0]?.url || "/images/hero-shopping-items.png",
        condition: p.condition,
        categoryName: cat?.name || "General",
        vendorId: vendor?.id,
        vendorName: vendor?.storeName,
        vendorSlug: vendor?.slug,
        vendorWhatsApp: vendor?.whatsapp,
        vendorCampus: campus?.name,
      };
    });
}

export async function getMockNotifications() {
  const notifications = loadMockJson<MockNotification[]>(
    "notifications.json",
    "array"
  );
  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  };
}

export async function getMockConversations() {
  const { products, userMap, vendorMap, campusMap } = loadDataset();
  const conversations = loadMockJson<MockConversation[]>(
    "conversations.json",
    "array"
  );
  const messages = loadMockJson<MockMessage[]>("messages.json", "array");
  const productMap = new Map(products.map((p) => [p.id, p]));

  return conversations.map((c) => {
    const buyer = userMap.get(c.buyerId);
    const vendor = vendorMap.get(c.vendorId);
    const campus = vendor ? campusMap.get(vendor.campusId) : undefined;
    const prod = c.productId ? productMap.get(c.productId) : undefined;
    const convMessages = messages.filter((m) => m.conversationId === c.id);
    const latest = convMessages[convMessages.length - 1];

    return {
      id: c.id,
      buyerId: c.buyerId,
      vendorId: c.vendorId,
      productId: c.productId ?? null,
      lastMessage: c.lastMessage ?? null,
      lastMessageAt: c.lastMessageAt,
      buyer: {
        id: buyer?.id || c.buyerId,
        fullName: buyer?.fullName || "Student Buyer",
        email: buyer?.email || "buyer.mock@campustrade.local",
      },
      vendor: {
        id: vendor?.id || c.vendorId,
        storeName: vendor?.storeName || "Campus Store",
        slug: vendor?.slug || "campus-store",
        logo: vendor?.logo ?? null,
        whatsapp: vendor?.whatsapp ?? null,
        userId: vendor?.userId || "mock-user-vendor-1",
        campus: campus ? { name: campus.name } : null,
      },
      product: prod
        ? {
            id: prod.id,
            title: prod.title,
            price: prod.price,
            slug: prod.slug,
            images: prod.images.slice(0, 1).map((img) => ({ url: img.url })),
          }
        : null,
      messages: latest
        ? [
            {
              id: latest.id,
              content: latest.content,
              isRead: latest.isRead,
              createdAt: latest.createdAt,
            },
          ]
        : [],
      _count: {
        messages: convMessages.filter((m) => !m.isRead).length,
      },
    };
  });
}

export async function getMockConversationMessages(conversationId: string) {
  const { userMap, vendorMap } = loadDataset();
  const conversations = await getMockConversations();
  const target =
    conversations.find((c) => c.id === conversationId) || conversations[0];
  if (!target) return null;

  const messages = loadMockJson<MockMessage[]>("messages.json", "array");
  const convMsgs = messages
    .filter((m) => m.conversationId === target.id)
    .map((m) => {
      const sender = userMap.get(m.senderId);
      const isVendorSender = Array.from(vendorMap.values()).some(
        (v) => v.userId === m.senderId
      );
      return {
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        content: m.content,
        isRead: m.isRead,
        createdAt: m.createdAt,
        sender: {
          id: m.senderId,
          fullName: sender?.fullName || "Campus Member",
          role: sender?.role || (isVendorSender ? "VENDOR" : "BUYER"),
        },
      };
    });

  return {
    conversation: target,
    messages: convMsgs,
  };
}

export async function getMockVendorDashboardData() {
  const { vendors, products, campusMap, flatCategoryMap } = loadDataset();
  const orders = loadMockJson<MockOrder[]>("orders.json", "array");
  const dashboard = loadMockJson<MockDashboardData>("dashboard.json", "object");

  const vendor =
    vendors.find((v) => v.id === dashboard.vendorDashboard.vendorId) ||
    vendors[0];
  const campus = campusMap.get(vendor.campusId);

  const vendorProducts = products
    .filter((p) => p.vendorId === vendor.id)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const productMap = new Map(products.map((p) => [p.id, p]));
  const vendorOrders = orders
    .filter((o) => o.vendorId === vendor.id)
    .map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      buyerName: o.buyerName,
      totalAmount: o.totalAmount,
      status: o.status,
      escrow_status: o.escrow_status,
      paid_at: o.paid_at ? new Date(o.paid_at) : null,
      createdAt: new Date(o.createdAt),
      items: o.items.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        product: {
          id: item.productId,
          title: productMap.get(item.productId)?.title || "Campus Listing",
        },
      })),
    }));

  return {
    vendor: {
      id: vendor.id,
      storeName: vendor.storeName,
      slug: vendor.slug,
      status: vendor.status as any,
      rejectionReason: null,
      layout: vendor.layout,
      brandColor: vendor.brandColor || "#059669",
      accessState: vendor.accessState as any,
      accessExpiresAt: vendor.accessExpiresAt
        ? new Date(vendor.accessExpiresAt)
        : null,
      campus: campus
        ? { id: campus.id, name: campus.name, slug: campus.slug }
        : { id: vendor.campusId, name: "Campus", slug: "campus" },
      products: vendorProducts.slice(0, 5).map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        status: p.status,
        stock: p.stock,
        viewsCount: p.viewsCount,
        createdAt: new Date(p.createdAt),
        images: p.images.slice(0, 1).map((img) => ({ url: img.url })),
        category: {
          name: flatCategoryMap.get(p.categoryId)?.name || "General",
        },
      })),
      orders: vendorOrders.slice(0, 5),
    },
    totalProducts: vendorProducts.length,
    publishedProducts: vendorProducts.filter((p) => p.status === "PUBLISHED")
      .length,
    totalViews: vendorProducts.reduce((sum, p) => sum + p.viewsCount, 0),
    totalOrders: Math.max(
      vendorOrders.length,
      dashboard.vendorDashboard.totalOrders
    ),
  };
}

export async function getMockVendorInventoryProducts() {
  const { vendors, products, flatCategoryMap } = loadDataset();
  const dashboard = loadMockJson<MockDashboardData>("dashboard.json", "object");
  const vendor =
    vendors.find((v) => v.id === dashboard.vendorDashboard.vendorId) ||
    vendors[0];

  const list = products
    .filter((p) => p.vendorId === vendor.id)
    .map((p) => {
      const cat = flatCategoryMap.get(p.categoryId);
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        comparePrice: p.comparePrice ?? null,
        stock: p.stock,
        status: p.status,
        condition: p.condition,
        viewsCount: p.viewsCount,
        createdAt: p.createdAt,
        images: p.images
          .slice(0, 1)
          .map((img) => ({ id: img.id, url: img.url })),
        category: {
          id: p.categoryId,
          name: cat?.name || "General",
          slug: cat?.slug || "general",
        },
        variants: p.variants || [],
        promotions: p.promotions || [],
        _count: {
          orderItems: p.status === "PUBLISHED" ? 1 : 0,
          productReviews: p.reviewCount,
        },
      };
    });

  return { vendor, products: list };
}

export async function getMockVendorOrdersList() {
  const { vendors, products } = loadDataset();
  const orders = loadMockJson<MockOrder[]>("orders.json", "array");
  const dashboard = loadMockJson<MockDashboardData>("dashboard.json", "object");
  const vendor =
    vendors.find((v) => v.id === dashboard.vendorDashboard.vendorId) ||
    vendors[0];
  const productMap = new Map(products.map((p) => [p.id, p]));

  return orders
    .filter((o) => o.vendorId === vendor.id)
    .map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      buyerId: o.buyerId,
      status: o.status,
      escrow_status: o.escrow_status,
      escrow_mode: o.escrow_mode,
      buyerName: o.buyerName,
      buyerEmail: o.buyerEmail,
      buyerPhone: o.buyerPhone,
      deliveryAddress: o.deliveryAddress,
      deliveryMethod: o.deliveryMethod,
      notes: o.notes ?? null,
      subtotal: o.subtotal,
      commission: o.commission,
      seller_amount: o.seller_amount,
      totalAmount: o.totalAmount,
      paid_at: o.paid_at ?? null,
      delivered_at: o.delivered_at ?? null,
      confirmed_at: o.confirmed_at ?? null,
      dispute_deadline: o.dispute_deadline ?? null,
      createdAt: o.createdAt,
      buyerCampus: "University of Lagos (UNILAG)",
      deliveryCode: { attempts: 0, locked: false },
      items: o.items.map((item) => {
        const prod = productMap.get(item.productId);
        return {
          id: item.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          variantDetails: item.variantDetails ?? null,
          product: {
            id: prod?.id || item.productId,
            title: prod?.title || "Campus Listing",
            slug: prod?.slug || "campus-listing",
            images: prod?.images?.slice(0, 1).map((img) => ({ url: img.url })) || [],
          },
        };
      }),
    }));
}

export async function getMockAdminOverviewData(): Promise<AdminOverviewPayload> {
  const { campuses, users, vendors, products, campusMap, userMap, vendorMap, flatCategoryMap } =
    loadDataset();
  const orders = loadMockJson<MockOrder[]>("orders.json", "array");
  const dashboard = loadMockJson<MockDashboardData>("dashboard.json", "object");

  const statusBuckets = ["DELIVERED", "CONFIRMED", "PENDING", "CANCELLED"].map(
    (status) => {
      const matched = orders.filter((o) => o.status === status);
      return {
        status,
        count: matched.length,
        revenue: matched.reduce((sum, o) => sum + o.totalAmount, 0),
      };
    }
  );

  return {
    generatedAt: new Date().toISOString(),
    kpis: dashboard.adminOverview.kpis,
    analytics: {
      dailySeries: dashboard.adminOverview.dailySeries,
      orderStatuses: statusBuckets,
      totalRevenue: dashboard.adminOverview.kpis.totalRevenue,
      avgOrderValue: dashboard.adminOverview.kpis.avgOrderValue,
      campuses: campuses.map((c) => {
        const cVendors = vendors.filter((v) => v.campusId === c.id);
        const cVendorIds = new Set(cVendors.map((v) => v.id));
        return {
          id: c.id,
          name: c.name,
          slug: c.slug,
          vendors: cVendors.length,
          products: products.filter((p) => cVendorIds.has(p.vendorId)).length,
        };
      }),
      vendorBreakdown: {
        approved: vendors.filter((v) => v.status === "APPROVED").length,
        pending: vendors.filter((v) => v.status === "PENDING").length,
        other: vendors.filter(
          (v) => v.status !== "APPROVED" && v.status !== "PENDING"
        ).length,
        student: vendors.filter((v) => v.sellerType !== "guest").length,
        nonStudent: vendors.filter((v) => v.sellerType === "guest").length,
      },
      productBreakdown: {
        published: products.filter((p) => p.status === "PUBLISHED").length,
        draft: products.filter((p) => p.status === "DRAFT").length,
        flaggedOrHidden: products.filter(
          (p) => p.status === "HIDDEN" || p.status === "FLAGGED"
        ).length,
      },
      userBreakdown: {
        total: users.length,
        buyers: users.filter((u) => u.role === "BUYER").length,
        vendors: users.filter((u) => u.role === "VENDOR").length,
        ambassadors: users.filter((u) => u.role === "AMBASSADOR").length,
        last30Days: users.length,
      },
    },
    traffic: dashboard.adminOverview.traffic,
    recentVendors: vendors.slice(0, 5).map((v) => ({
      id: v.id,
      storeName: v.storeName,
      status: v.status,
      createdAt: v.createdAt,
      userFullName: userMap.get(v.userId)?.fullName || "Campus Seller",
      campusName: campusMap.get(v.campusId)?.name || "Campus",
      productCount: products.filter((p) => p.vendorId === v.id).length,
    })),
    recentProducts: products.slice(0, 5).map((p) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      status: p.status,
      vendorStoreName: vendorMap.get(p.vendorId)?.storeName || "Campus Store",
      categoryName: flatCategoryMap.get(p.categoryId)?.name || "General",
    })),
  };
}

export async function getMockAdminProductsData() {
  const { products, vendorMap, campusMap, flatCategoryMap } = loadDataset();
  return {
    products: products.map((p) => {
      const vendor = vendorMap.get(p.vendorId);
      const campus = vendor ? campusMap.get(vendor.campusId) : undefined;
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        stock: p.stock,
        status: p.status,
        isFeatured: p.isFeatured,
        viewsCount: p.viewsCount,
        createdAt: p.createdAt,
        category: { name: flatCategoryMap.get(p.categoryId)?.name || "General" },
        vendor: {
          storeName: vendor?.storeName || "Campus Store",
          campus: { name: campus?.name || "Campus" },
        },
        images: p.images.slice(0, 1).map((img) => ({ url: img.url })),
      };
    }),
    totalCount: products.length,
    publishedCount: products.filter((p) => p.status === "PUBLISHED").length,
    hiddenCount: products.filter((p) => p.status === "HIDDEN").length,
    flaggedCount: products.filter((p) => p.status === "FLAGGED").length,
  };
}

export async function getMockAdminOrdersData() {
  const { products, vendorMap, campusMap } = loadDataset();
  const orders = loadMockJson<MockOrder[]>("orders.json", "array");
  const productMap = new Map(products.map((p) => [p.id, p]));

  return {
    orders: orders.map((o) => {
      const vendor = vendorMap.get(o.vendorId);
      const campus = vendor ? campusMap.get(vendor.campusId) : undefined;
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        buyerName: o.buyerName,
        buyerEmail: o.buyerEmail,
        buyerPhone: o.buyerPhone,
        totalAmount: o.totalAmount,
        status: o.status,
        escrow_status: o.escrow_status,
        deliveryMethod: o.deliveryMethod,
        createdAt: o.createdAt,
        vendor: {
          storeName: vendor?.storeName || "Campus Store",
          campus: { name: campus?.name || "Campus" },
        },
        items: o.items.map((item) => {
          const prod = productMap.get(item.productId);
          return {
            id: item.id,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            product: {
              title: prod?.title || "Campus Listing",
              images: prod?.images?.slice(0, 1).map((img) => ({ url: img.url })) || [],
            },
          };
        }),
      };
    }),
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.status === "PENDING").length,
    deliveredOrders: orders.filter((o) => o.status === "DELIVERED").length,
    totalRevenue: orders.reduce((sum, o) => sum + o.totalAmount, 0),
  };
}

export async function getMockAdminVendorsData() {
  const { vendors, products, campusMap, userMap } = loadDataset();
  const orders = loadMockJson<MockOrder[]>("orders.json", "array");

  return vendors.map((v) => {
    const user = userMap.get(v.userId);
    const campus = campusMap.get(v.campusId);
    return {
      id: v.id,
      storeName: v.storeName,
      slug: v.slug,
      status: v.status,
      sellerType: v.sellerType,
      campusId: v.campusId,
      whatsapp: v.whatsapp,
      faculty: v.faculty ?? null,
      department: v.department ?? null,
      businessCategory: v.businessCategory ?? null,
      businessAddress: v.businessAddress ?? null,
      governmentIdType: null,
      cacNumber: null,
      idDocumentPath: null,
      selfieDocumentPath: null,
      businessPhotoPath: null,
      studentIdUrl: null,
      adminNotes: "Mock vendor record",
      verificationTier: v.verificationTier,
      payoutDelayHours: v.payoutDelayHours,
      isTrustedSeller: v.isTrustedSeller,
      isRegisteredBusiness: v.isRegisteredBusiness,
      rejectionReason: null,
      logo: v.logo ?? null,
      createdAt: v.createdAt,
      user: {
        fullName: user?.fullName || "Campus Seller",
        email: user?.email || "seller.mock@campustrade.local",
        phone: user?.phone ?? null,
      },
      campus: {
        id: v.campusId,
        name: campus?.name || "Campus",
        slug: campus?.slug || "campus",
      },
      _count: {
        products: products.filter((p) => p.vendorId === v.id).length,
        orders: orders.filter((o) => o.vendorId === v.id).length,
      },
    };
  });
}

// ---------------------------------------------------------------------------
// Phase 5: Write-Protection & Cart Validation Helpers
// ---------------------------------------------------------------------------

export function validateMockCartAction(input: {
  action: "add" | "update" | "remove" | "validate_all";
  productId?: string;
  quantity?: number;
  items?: Array<{ id: string; quantity: number }>;
}): { status: number; body: Record<string, any> } {
  const { action, productId, quantity = 1, items } = input;
  if (action === "remove") {
    return { status: 200, body: { success: true, valid: true, mockMode: true } };
  }

  const { products } = loadDataset();

  if (action === "add" || action === "update") {
    if (!productId) {
      return { status: 400, body: { error: "Product ID is required" } };
    }
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return {
        status: 404,
        body: { error: "Product no longer exists in marketplace." },
      };
    }
    if (product.status !== "PUBLISHED") {
      return {
        status: 400,
        body: { error: `"${product.title}" is currently not available for purchase.` },
      };
    }
    if (product.stock <= 0) {
      return {
        status: 400,
        body: { error: `"${product.title}" is out of stock.` },
      };
    }
    if (quantity > product.stock) {
      return {
        status: 400,
        body: {
          error: `Only ${product.stock} unit(s) of "${product.title}" available in stock.`,
          availableStock: product.stock,
        },
      };
    }
    return {
      status: 200,
      body: {
        success: true,
        valid: true,
        mockMode: true,
        product: {
          id: product.id,
          title: product.title,
          price: product.price,
          stock: product.stock,
          status: product.status,
        },
      },
    };
  }

  if (action === "validate_all" && items) {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const adjustments: Array<{
      id: string;
      title: string;
      reason: string;
      adjustedQuantity?: number;
    }> = [];

    for (const item of items) {
      const mockProd = productMap.get(item.id);
      if (!mockProd || mockProd.status !== "PUBLISHED") {
        adjustments.push({
          id: item.id,
          title: mockProd?.title || "Unknown item",
          reason: "Product is no longer available",
          adjustedQuantity: 0,
        });
      } else if (item.quantity > mockProd.stock) {
        adjustments.push({
          id: item.id,
          title: mockProd.title,
          reason: `Stock limited to ${mockProd.stock}`,
          adjustedQuantity: Math.max(0, mockProd.stock),
        });
      }
    }

    return {
      status: 200,
      body: {
        success: true,
        valid: adjustments.length === 0,
        adjustments,
        mockMode: true,
      },
    };
  }

  return { status: 200, body: { success: true, valid: true, mockMode: true } };
}

export function buildMockWriteBlockedPayload(operation: string) {
  return {
    success: false,
    mockMode: true,
    persisted: false,
    error: `Mock Data Mode is active: "${operation}" is disabled to prevent accidental database mutations.`,
  };
}
