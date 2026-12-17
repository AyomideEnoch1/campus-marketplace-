import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { ProductInteractiveView } from "@/components/marketplace/ProductInteractiveView";
import { ProductReviewsSection } from "@/components/marketplace/ProductReviewsSection";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { TrustBar } from "@/components/marketplace/TrustBar";
import { getEffectiveProductPrice } from "@/lib/promotions";
import { getProductBySlug, getCachedRelatedProducts } from "@/lib/db/queries";
import { getVendorWebsiteUrl } from "@/lib/vendor-website";

export const revalidate = 120;

interface ProductPageProps {
  params: { slug: string };
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);

  if (!product || product.status !== "PUBLISHED") {
    return { title: "Product Not Found | ọjà" };
  }

  return {
    title: `${product.title} - ₦${product.price.toLocaleString()} | ọjà`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: product.title,
      description: product.description.slice(0, 160),
      images: product.images?.[0] ? [{ url: product.images[0].url }] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const product = await getProductBySlug(params.slug);

  if (!product || product.status !== "PUBLISHED") {
    notFound();
  }

  // If reached via legacy `/product/<id>` link (e.g. older emails/notifications), redirect to canonical slug
  let decodedParam = params.slug;
  try {
    decodedParam = decodeURIComponent(params.slug);
  } catch {}
  if (product.slug && decodedParam !== product.slug) {
    redirect(`/product/${encodeURIComponent(product.slug)}`);
  }

  const [relatedRaw, vendorWebsiteUrl] = await Promise.all([
    getCachedRelatedProducts(product.categoryId, product.id),
    getVendorWebsiteUrl(product.vendor.id),
  ]);

  const serverNow = new Date();
  const productPriceInfo = getEffectiveProductPrice(product, serverNow);
  const enrichedProduct = {
    ...product,
    vendor: {
      ...product.vendor,
      websiteUrl: vendorWebsiteUrl,
    },
    effectivePrice: productPriceInfo.effectivePrice,
    promo: productPriceInfo.activePromo,
    activePromo: productPriceInfo.activePromo,
  };

  const relatedProducts = relatedRaw.map((p) => {
    const pPriceInfo = getEffectiveProductPrice(p, serverNow);
    return {
      ...p,
      effectivePrice: pPriceInfo.effectivePrice,
      promo: pPriceInfo.activePromo,
      activePromo: pPriceInfo.activePromo,
    };
  });

  return (
    <div className="bg-white min-h-screen pb-20">
      {/* Breadcrumb Navigation */}
      <div className="border-b border-neutral-100 bg-neutral-50/50 py-3 text-xs text-neutral-500">
        <div className="container mx-auto px-4 flex items-center gap-1.5 flex-wrap">
          <Link href="/" className="hover:text-neutral-900 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
          <Link href="/shop" className="hover:text-neutral-900 transition-colors">
            Marketplace
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
          <Link
            href={`/shop?category=${product.category.slug}`}
            prefetch={false}
            className="hover:text-neutral-900 transition-colors"
          >
            {product.category.name}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
          <span className="font-semibold text-neutral-800 truncate max-w-[200px]">
            {product.title}
          </span>
        </div>
      </div>

      {/* Main Interactive Product View */}
      <div className="container mx-auto px-4 py-8 md:py-12 space-y-12">
        <ProductInteractiveView product={enrichedProduct as any} />

        {/* Customer Reviews Section */}
        <ProductReviewsSection
          productId={product.id}
          productTitle={product.title}
          productImage={product.images[0]?.url}
          sellerId={product.vendor.id}
          sellerUserId={product.vendor.userId}
          sellerStoreName={product.vendor.storeName}
        />
      </div>

      {/* Related Products Carousel / Grid */}
      {relatedProducts.length > 0 && (
        <section className="py-14 bg-neutral-50/60 border-t border-neutral-100 mt-12">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-950">
                  Related Campus Listings
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Similar items available in {product.category.name}
                </p>
              </div>
              <Link
                href={`/shop?category=${product.category.slug}`}
                prefetch={false}
                className="text-xs font-bold text-emerald-600 hover:underline"
              >
                View all in category &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p as any} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust Guarantees */}
      <TrustBar />
    </div>
  );
}
