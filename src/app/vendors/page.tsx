import Link from "next/link";
import {
  ShoppingBag,
  MapPin,
  Package,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Globe,
  MessageCircle,
  MessageSquare,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCachedSiteCms, getCachedVendorsPageData } from "@/lib/db/queries";
import { clampPage } from "@/lib/db/selects";
import {
  buildWhatsAppUrl,
  buildSafeWebsiteUrl,
  formatWebsiteLabel,
} from "@/lib/utils";
import { getVendorWebsiteUrls } from "@/lib/vendor-website";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { MobileVendorCard } from "@/components/marketplace/MobileVendorCard";

export const revalidate = 120;

export const metadata = {
  title: "Student Vendors Directory | ọjà",
  description:
    "Browse verified student-run businesses and independent campus sellers.",
};

interface VendorsPageProps {
  searchParams: {
    campus?: string;
    page?: string;
  };
}

export default async function VendorsPage({ searchParams }: VendorsPageProps) {
  const { campus } = searchParams;
  const currentPage = clampPage(searchParams.page);

  const [{ vendors, totalVendors, totalPages, page }, cms] = await Promise.all([
    getCachedVendorsPageData(campus, currentPage, 18),
    getCachedSiteCms(),
  ]);

  const websiteMap = await getVendorWebsiteUrls(vendors.map((v) => v.id));

  return (
    <div className="min-h-screen bg-neutral-50/60 pb-20">
      {/* Header */}
      <section className="bg-gradient-to-b from-emerald-50/80 via-emerald-50/30 to-white text-neutral-950 py-10 sm:py-14 px-4 border-b border-neutral-100">
        <div className="container mx-auto max-w-4xl text-center space-y-3">
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-neutral-950">
            {cms.vendors_page_title}
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 max-w-2xl mx-auto">
            {cms.vendors_page_subtitle}
          </p>
        </div>
      </section>

      {/* Header Info & Seller CTA */}
      <div className="border-b border-neutral-200 bg-white sticky top-16 md:top-20 z-20 py-3 shadow-xs">
        <div className="container mx-auto px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{totalVendors} Verified Student Stores Active</span>
          </div>

          <Link href="/auth/register?role=vendor">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              {cms.vendors_page_cta_label} &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Vendors Grid */}
      <div className="container mx-auto px-4 py-10">
        {/* Mobile Uiverse Vendor Cards */}
        <div className="grid grid-cols-1 gap-7 sm:hidden">
          {vendors.map((v) => {
            const whatsappUrl = buildWhatsAppUrl(
              v.whatsapp,
              `Hi ${v.storeName}, I found your storefront on ọjà and would like to make an enquiry.`
            );
            const safeWebsiteUrl = buildSafeWebsiteUrl(websiteMap.get(v.id));
            return (
              <MobileVendorCard
                key={v.id}
                slug={v.slug}
                storeName={v.storeName}
                storeDescription={v.storeDescription}
                logo={v.logo}
                banner={v.banner}
                brandColor={v.brandColor}
                campusName={v.campus?.name}
                faculty={v.faculty}
                productCount={v._count.products}
                whatsappUrl={whatsappUrl}
                websiteUrl={safeWebsiteUrl}
              />
            );
          })}
        </div>

        {/* Tablet & Desktop Vendor Cards */}
        <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {vendors.map((v) => (
            <div
              key={v.id}
              className="group rounded-3xl bg-white border border-neutral-200/80 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Store Header Banner */}
                <div className="h-32 w-full relative bg-neutral-900 overflow-hidden">
                  {v.banner ? (
                    <img
                      src={v.banner}
                      alt={v.storeName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div
                      className="w-full h-full opacity-80"
                      style={{
                        background: `linear-gradient(135deg, ${v.brandColor || "#059669"} 0%, #0F172A 100%)`,
                      }}
                    />
                  )}
                  <div className="absolute top-3 right-3">
                    <Badge
                      variant="dark"
                      className="bg-black/60 backdrop-blur-md text-[10px] uppercase font-bold text-white border-0 shrink-0 whitespace-nowrap"
                    >
                      {v.layout} template
                    </Badge>
                  </div>
                </div>

                {/* Logo & Info */}
                <div className="p-6 pt-0 relative space-y-3">
                  <div className="-mt-10 mb-2 relative">
                    <div className="w-16 h-16 rounded-2xl border-4 border-white overflow-hidden shadow-md bg-white">
                      {v.logo ? (
                        <img
                          src={v.logo}
                          alt={v.storeName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center font-bold text-xl text-white"
                          style={{ backgroundColor: v.brandColor || "#059669" }}
                        >
                          {v.storeName[0]}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="font-bold text-base text-neutral-950 group-hover:text-emerald-700 transition-colors truncate">
                        {v.storeName}
                      </h3>
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    </div>

                    <p className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{v.campus?.name}</span>
                      {v.faculty && (
                        <span className="truncate">&bull; {v.faculty}</span>
                      )}
                    </p>
                  </div>

                  <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                    {v.storeDescription ||
                      "Verified campus student storefront."}
                  </p>

                  <div className="pt-2 flex items-center justify-between text-xs text-neutral-500 border-t border-neutral-100">
                    <span className="font-semibold text-neutral-800 flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-neutral-400" />
                      {v._count.products} Products Listed
                    </span>
                    {(() => {
                      const whatsappUrl = buildWhatsAppUrl(
                        v.whatsapp,
                        `Hi ${v.storeName}, I found your storefront on ọjà and would like to make an enquiry.`
                      );
                      return whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1 text-[11px] hover:underline"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                          Chat on WhatsApp
                        </a>
                      ) : (
                        <span className="text-emerald-600 font-bold flex items-center gap-1 text-[11px]">
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                          WhatsApp Chat
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* View Store & Website Buttons */}
              <div className="p-6 pt-0 space-y-2">
                {(() => {
                  const safeWebsiteUrl = buildSafeWebsiteUrl(websiteMap.get(v.id));
                  if (!safeWebsiteUrl) return null;
                  return (
                    <a
                      href={safeWebsiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 w-full px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-200/80 hover:border-emerald-300 hover:bg-emerald-50/50 text-neutral-700 hover:text-emerald-800 text-[11px] font-bold transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{formatWebsiteLabel(safeWebsiteUrl)}</span>
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                    </a>
                  );
                })()}
                <Link href={`/store/${v.slug}`} prefetch={false} className="block">
                  <Button
                    variant="outline"
                    className="w-full border-neutral-200 hover:border-emerald-600 hover:bg-emerald-50 text-neutral-900 hover:text-emerald-800 font-bold text-xs h-10 rounded-xl justify-between group/btn"
                  >
                    <span>Visit Storefront</span>
                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            {page > 1 && (
              <Link
                href={`/vendors?${new URLSearchParams({
                  ...(campus ? { campus } : {}),
                  page: String(page - 1),
                }).toString()}`}
                prefetch={false}
              >
                <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
                  &larr; Previous
                </Button>
              </Link>
            )}
            <span className="px-3 py-1.5 text-xs font-semibold text-neutral-600">
              Page {page} of {totalPages}
            </span>
            {page < totalPages && (
              <Link
                href={`/vendors?${new URLSearchParams({
                  ...(campus ? { campus } : {}),
                  page: String(page + 1),
                }).toString()}`}
                prefetch={false}
              >
                <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
                  Next &rarr;
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
