export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  Package,
  Eye,
  ShoppingBag,
  TrendingUp,
  PlusCircle,
  ExternalLink,
  Palette,
  MapPin,
  Clock,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Lock,
  ArrowRight,
  CreditCard,
  Wallet,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatNGN, formatDate } from "@/lib/utils";
import { computeVendorEntitlements } from "@/lib/vendor-entitlements";
import { DeviceNotificationPrompt } from "@/components/notifications/DeviceNotificationPrompt";
import { isMockDataMode } from "@/config/data-mode";
import { getMockVendorDashboardData } from "@/lib/mock-data/provider";

async function getVendorDashboardData(userId: string) {
  if (isMockDataMode()) {
    return getMockVendorDashboardData();
  }
  const vendor = await prisma.vendorProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      storeName: true,
      slug: true,
      status: true,
      rejectionReason: true,
      layout: true,
      brandColor: true,
      accessState: true,
      accessExpiresAt: true,
      campus: { select: { id: true, name: true, slug: true } },
      products: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          status: true,
          stock: true,
          viewsCount: true,
          createdAt: true,
          images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
          category: { select: { name: true } },
        },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          orderNumber: true,
          buyerName: true,
          totalAmount: true,
          status: true,
          escrow_status: true,
          paid_at: true,
          createdAt: true,
          items: {
            select: {
              id: true,
              quantity: true,
              product: { select: { id: true, title: true } },
            },
          },
        },
      },
    },
  });

  if (!vendor) return null;

  // Aggregate stats in parallel instead of sequentially
  const [totalProducts, publishedProducts, viewsAggregation, totalOrders] = await Promise.all([
    prisma.product.count({ where: { vendorId: vendor.id } }),
    prisma.product.count({ where: { vendorId: vendor.id, status: "PUBLISHED" } }),
    prisma.product.aggregate({
      where: { vendorId: vendor.id },
      _sum: { viewsCount: true },
    }),
    prisma.order.count({ where: { vendorId: vendor.id } }),
  ]);
  const totalViews = viewsAggregation._sum.viewsCount || 0;

  return {
    vendor,
    totalProducts,
    publishedProducts,
    totalViews,
    totalOrders,
  };
}

export default async function VendorDashboardPage() {
  const session = await getSession();
  if (!session) return null;

  const data = await getVendorDashboardData(session.id);
  if (!data) return null;

  const { vendor, totalProducts, publishedProducts, totalViews, totalOrders } = data;
  // Fetch dynamic platform pricing & payment restriction from SiteSetting in a single query
  const pricingSettings = await prisma.siteSetting.findMany({
    where: {
      key: {
        in: [
          "vendor_access_fee",
          "vendor_access_duration_days",
          "require_vendor_payment",
          "enable_standard_vendor_access",
          "enable_founding_vendor_coupon",
        ],
      },
    },
    select: { key: true, value: true },
  });
  const pricingMap = new Map(pricingSettings.map((s) => [s.key, s.value]));
  const feeValue = pricingMap.get("vendor_access_fee");
  const durationValue = pricingMap.get("vendor_access_duration_days");
  const vendorAccessFee = feeValue ? parseInt(feeValue, 10) || 15000 : 15000;
  const vendorAccessDurationDays = durationValue ? parseInt(durationValue, 10) || 365 : 365;
  const paymentRestrictionEnabled = pricingMap.get("require_vendor_payment") !== "false";
  const standardVendorAccessEnabled = pricingMap.get("enable_standard_vendor_access") !== "false";
  const foundingVendorCouponEnabled = pricingMap.get("enable_founding_vendor_coupon") !== "false";

  const entitlements = computeVendorEntitlements(vendor, {
    paymentRestrictionEnabled,
    standardVendorAccessEnabled,
    foundingVendorCouponEnabled,
  });

  const stats = [
    {
      label: "Total Products",
      value: totalProducts,
      sub: `${publishedProducts} live on shop`,
      icon: Package,
      color: "text-emerald-600 bg-emerald-50",
      href: "/dashboard/products",
    },
    {
      label: "Listing Views",
      value: totalViews,
      sub: "Student impressions",
      icon: Eye,
      color: "text-blue-600 bg-blue-50",
      href: "/dashboard/products",
    },
    {
      label: "Order Requests",
      value: totalOrders,
      sub: "Direct buyer inquiries",
      icon: ShoppingBag,
      color: "text-amber-600 bg-amber-50",
      href: "/dashboard/orders",
    },
    {
      label: "Store Layout",
      value: vendor.layout.toUpperCase(),
      sub: "Switchable in customizer",
      icon: Palette,
      color: "text-purple-600 bg-purple-50",
      href: "/dashboard/customize",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight">
              Welcome, {vendor.storeName}
            </h1>
            <Badge
              variant={vendor.status === "APPROVED" ? "default" : "warning"}
              className="text-xs"
            >
              {vendor.status}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Manage your campus catalog, review order requests, and customize your storefront
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {vendor.status === "APPROVED" ? (
            <Link href="/dashboard/products/new">
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 text-xs">
                <PlusCircle className="w-4 h-4" /> Add Product
              </Button>
            </Link>
          ) : (
            <Button
              size="sm"
              disabled
              className="bg-neutral-200 text-neutral-400 cursor-not-allowed font-bold gap-2 text-xs"
              title="Administrator approval required to upload products"
            >
              <Lock className="w-4 h-4" /> Add Product
            </Button>
          )}
          <Link href={`/store/${vendor.slug}`} target="_blank">
            <Button variant="outline" size="sm" className="font-semibold gap-1.5 text-xs">
              <ShoppingBag className="w-4 h-4" /> Live Store
            </Button>
          </Link>
        </div>
      </div>

      {/* Access & Status Banners */}
      {entitlements.accessState === "EXPIRED" && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0 text-red-600">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-red-950">Store Access Expired</h3>
              <p className="text-xs text-red-700 mt-0.5">
                Your vendor access has expired and your public products are hidden. Pay now to restore instant dashboard publishing and public storefront visibility.
              </p>
            </div>
          </div>
          <Link href="/dashboard/activate" className="shrink-0">
            <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs gap-1.5 shadow-sm">
              Pay to Restore Access <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      )}

      {(entitlements.accessState === "UNPAID" || entitlements.accessState === "RELEASED") && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-700">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-amber-950">Store Access Inactive</h3>
              <p className="text-xs text-amber-800 mt-0.5">
                Activate your store access by redeeming a Founding Vendor coupon code or completing payment to unlock 0% commission selling and publish products.
              </p>
            </div>
          </div>
          <Link href="/dashboard/activate" className="shrink-0">
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 shadow-sm">
              Activate Store Access <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      )}

      {entitlements.hasAccess && entitlements.isExpiringSoon && (
        <div className="p-4 rounded-2xl bg-yellow-50 border border-yellow-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center shrink-0 text-yellow-800">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-yellow-950">
                Access Expiring in {entitlements.daysUntilExpiry} Day{entitlements.daysUntilExpiry === 1 ? "" : "s"}
              </h3>
              <p className="text-xs text-yellow-800 mt-0.5">
                Your store access ends on {formatDate(vendor.accessExpiresAt!)}. Pay now to maintain uninterrupted access, keep 0% commission, and prevent your products from being hidden.
              </p>
            </div>
          </div>
          <Link href="/dashboard/activate" className="shrink-0">
            <Button size="sm" className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-xs gap-1.5 shadow-sm">
              Pay to Keep Access <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      )}

      {vendor.status === "PENDING" && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0 text-blue-700">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-blue-950">Credentials Under Review</h3>
            <p className="text-xs text-blue-800 mt-0.5">
              Your store application and credentials are being reviewed by administrators. Product uploading is disabled until your account has been approved. Once approved, you will be able to upload products and publish them live to the public campus marketplace.
            </p>
          </div>
        </div>
      )}

      {vendor.status === "REJECTED" && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center shrink-0 text-rose-700">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-rose-950">Vendor Application Rejected</h3>
            <p className="text-xs text-rose-800 mt-0.5">
              Your vendor registration was rejected{vendor.rejectionReason ? `: ${vendor.rejectionReason}` : ""}. Product uploading is disabled. Please contact campus support to update your verification documents.
            </p>
          </div>
        </div>
      )}

      {/* Device Push Notifications Banner */}
      <DeviceNotificationPrompt />

      {/* Storefront Access & Pricing Plan */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white border border-neutral-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold text-sm sm:text-base text-neutral-900">
                Storefront Access &amp; Pricing
              </h3>
              <Badge
                className={`text-[10px] font-bold ${
                  entitlements.hasAccess
                    ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                    : "bg-amber-100 text-amber-800 border-amber-300"
                }`}
              >
                {entitlements.hasAccess
                  ? entitlements.planType === "coupon"
                    ? "Founding Coupon (Active)"
                    : "Standard Plan (Active)"
                  : "Access Inactive"}
              </Badge>
            </div>
            <p className="text-xs text-neutral-600">
              Platform Fee: <strong className="text-neutral-900 font-bold">{formatNGN(vendorAccessFee)}</strong> / {vendorAccessDurationDays === 365 ? "1 Year" : `${vendorAccessDurationDays} Days`} &bull; 0% Commission &bull; 50 listing slots
            </p>
            {entitlements.hasAccess && entitlements.accessExpiresAt && (
              <p className="text-[11px] text-emerald-700 font-medium">
                Active until {formatDate(entitlements.accessExpiresAt)} ({entitlements.daysRemaining} days remaining)
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 self-start md:self-auto">
          <Link href="/dashboard/activate">
            <Button
              variant={entitlements.hasAccess ? "outline" : "default"}
              size="sm"
              className={
                entitlements.hasAccess
                  ? "border-neutral-300 hover:bg-neutral-100 text-neutral-800 font-bold text-xs rounded-xl"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
              }
            >
              <span>{entitlements.hasAccess ? "Check Pricing & Options" : `Activate Now (${formatNGN(vendorAccessFee)})`}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <Link
              key={i}
              href={s.href}
              className="p-3 sm:p-5 rounded-2xl bg-white border border-neutral-200/80 shadow-xs flex items-center justify-between gap-2 hover:border-emerald-300 hover:shadow-md transition-all group cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs font-semibold text-neutral-500 uppercase tracking-wider truncate group-hover:text-neutral-700 transition-colors">
                  {s.label}
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-900 mt-0.5 sm:mt-1 group-hover:text-emerald-600 transition-colors">
                  {s.value}
                </h3>
                <p className="text-[10px] sm:text-xs text-neutral-400 mt-0.5 truncate">{s.sub}</p>
              </div>
              <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${s.color} group-hover:scale-105 transition-transform`}>
                <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/dashboard/products/new"
          className="p-4 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20 hover:scale-[1.01] transition-transform"
        >
          <PlusCircle className="w-6 h-6 mb-2" />
          <h4 className="font-bold text-sm">Add New Product</h4>
          <p className="text-xs text-emerald-100 mt-0.5">
            Upload pictures, set price in ₦, tags, and condition
          </p>
        </Link>

        <Link
          href="/dashboard/wallet"
          className="p-4 rounded-2xl bg-gradient-to-tr from-emerald-700 to-emerald-900 text-white shadow-md hover:scale-[1.01] transition-transform"
        >
          <Wallet className="w-6 h-6 mb-2 text-emerald-300" />
          <h4 className="font-bold text-sm">Payout Bank & Wallet</h4>
          <p className="text-xs text-emerald-200/90 mt-0.5">
            Set and verify your bank account to receive escrow earnings
          </p>
        </Link>

        <Link
          href="/dashboard/customize"
          className="p-4 rounded-2xl bg-gradient-to-tr from-neutral-800 to-neutral-900 text-white shadow-md hover:scale-[1.01] transition-transform"
        >
          <Palette className="w-6 h-6 mb-2 text-amber-400" />
          <h4 className="font-bold text-sm">Storefront Customizer</h4>
          <p className="text-xs text-neutral-300 mt-0.5">
            Switch between Grid, List, Showcase & Lookbook templates
          </p>
        </Link>

        <Link
          href={`/store/${vendor.slug}`}
          target="_blank"
          className="p-4 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md hover:scale-[1.01] transition-transform"
        >
          <ExternalLink className="w-6 h-6 mb-2 text-blue-200" />
          <h4 className="font-bold text-sm">Share Storefront URL</h4>
          <p className="text-xs text-blue-100 mt-0.5">
            {`/store/${vendor.slug}`}
          </p>
        </Link>
      </div>

      {/* Recent Products Section */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white border border-neutral-200/80 shadow-xs space-y-4 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-neutral-900">Recent Products</h3>
            <p className="text-xs text-neutral-500">Your latest uploaded inventory</p>
          </div>
          <Link
            href="/dashboard/products"
            className="text-xs font-bold text-emerald-600 hover:underline shrink-0"
          >
            Manage all ({totalProducts}) &rarr;
          </Link>
        </div>

        {vendor.products.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Package className="w-10 h-10 text-neutral-300 mx-auto" />
            <p className="text-sm font-semibold text-neutral-700">No products uploaded yet</p>
            <Link href="/dashboard/products/new">
              <Button size="sm">Create First Listing</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {vendor.products.map((prod) => (
              <div
                key={prod.id}
                className="py-3 px-2 sm:px-3 flex items-center justify-between gap-3 sm:gap-4 hover:bg-neutral-50/70 rounded-2xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-neutral-100 border border-neutral-200 overflow-hidden shrink-0">
                    {prod.images[0] ? (
                      <img
                        src={prod.images[0].url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
                        📦
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-xs sm:text-sm text-neutral-900 truncate" title={prod.title}>
                      {prod.title}
                    </p>
                    <p className="text-[11px] sm:text-xs text-neutral-500 truncate mt-0.5">
                      {prod.category.name} &bull; Stock: {prod.stock}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <div className="text-right">
                    <span className="font-extrabold text-xs sm:text-sm text-neutral-900 block whitespace-nowrap">
                      {formatNGN(prod.price)}
                    </span>
                    <Badge
                      variant={prod.status === "PUBLISHED" ? "default" : "secondary"}
                      className="text-[9px] sm:text-[10px] uppercase font-bold px-1.5 py-0 mt-0.5"
                    >
                      {prod.status}
                    </Badge>
                  </div>
                  <Link
                    href={`/dashboard/products/${prod.id}/edit`}
                    className="text-xs font-bold text-neutral-700 hover:text-neutral-950 bg-white hover:bg-neutral-100 px-3 py-1.5 rounded-xl border border-neutral-200 transition-colors shrink-0 shadow-2xs"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Order Requests Section */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white border border-neutral-200/80 shadow-xs space-y-4 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-neutral-900">Recent Order Requests</h3>
            <p className="text-xs text-neutral-500">Incoming buyer orders and escrow payment status</p>
          </div>
          <Link
            href="/dashboard/orders"
            className="text-xs font-bold text-emerald-600 hover:underline shrink-0"
          >
            View all ({totalOrders}) &rarr;
          </Link>
        </div>

        {vendor.orders.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <ShoppingBag className="w-10 h-10 text-neutral-300 mx-auto" />
            <p className="text-sm font-semibold text-neutral-700">No order requests yet</p>
            <p className="text-xs text-neutral-400 max-w-xs mx-auto">
              When students order from your catalog, their order and escrow payment status will show here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {vendor.orders.map((ord) => {
              const isPaid =
                Boolean(ord.paid_at) ||
                ["paid_held", "confirmed", "delivered", "released"].includes(ord.escrow_status);

              return (
                <div
                  key={ord.id}
                  className="py-3.5 px-2 sm:px-3 hover:bg-neutral-50/70 rounded-2xl transition-colors space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4 text-xs"
                >
                  {/* Top / Left: Icon + Order Ref + Buyer + Timestamp */}
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200/80 flex items-center justify-center shrink-0 text-neutral-700">
                      <ShoppingBag className="w-4 h-4 text-neutral-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-extrabold text-neutral-900 font-mono tracking-tight text-xs sm:text-sm whitespace-nowrap shrink-0">
                          #{ord.orderNumber}
                        </span>
                        <span className="text-neutral-500 text-xs truncate max-w-[170px] sm:max-w-none">
                          by <strong className="text-neutral-800 font-semibold">{ord.buyerName}</strong>
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        {formatDate(ord.createdAt)} &bull; {ord.items.length} item{ord.items.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>

                  {/* Bottom / Right: Badges + Amount + Manage Button */}
                  <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 pt-2 sm:pt-0 border-t border-neutral-100 sm:border-0 shrink-0">
                    {/* Status Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isPaid ? (
                        <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px] font-bold flex items-center gap-1 py-0.5 px-2 shrink-0">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Paid &bull; Escrow</span>
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-50 text-amber-900 border-amber-200 text-[10px] font-bold flex items-center gap-1 py-0.5 px-2 shrink-0">
                          <Clock className="w-3 h-3 text-amber-700" />
                          <span>Unpaid</span>
                        </Badge>
                      )}

                      <Badge
                        variant={
                          ord.status === "DELIVERED"
                            ? "default"
                            : ord.status === "CONFIRMED"
                            ? "campus"
                            : ord.status === "PENDING"
                            ? "warning"
                            : "destructive"
                        }
                        className="text-[10px] uppercase font-bold py-0.5 px-2 shrink-0"
                      >
                        {ord.status}
                      </Badge>
                    </div>

                    {/* Amount & Manage Button */}
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-extrabold text-xs sm:text-sm text-neutral-900 text-right whitespace-nowrap">
                        {formatNGN(ord.totalAmount)}
                      </span>

                      <Link
                        href="/dashboard/orders"
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 px-3 py-1.5 rounded-xl border border-emerald-200 transition-colors shrink-0 shadow-2xs"
                      >
                        Manage
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
