"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import {
  Heart,
  ShoppingBag,
  MessageCircle,
  MessageSquare,
  Share2,
  ShieldCheck,
  MapPin,
  Check,
  Box,
  Truck,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Globe,
  X,
  ArrowRight,
  Maximize2,
} from "lucide-react";
import { formatNGN, buildWhatsAppUrl, buildSafeWebsiteUrl } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";
import { ProductImageLightbox } from "./ProductImageLightbox";
import { PromoCountdown } from "./PromoCountdown";

interface ProductInteractiveViewProps {
  product: {
    id: string;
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
    images: { id: string; url: string; position: number }[];
    category: { id: string; name: string; slug: string };
    promo?: {
      id: string;
      label?: string | null;
      discountType: string;
      discountValue: number;
      promoPrice: number;
      discountPercent: number;
      savingsAmount: number;
      startAt: string;
      endAt: string;
      serverNow: string;
      secondsRemaining: number;
      isEndingSoon: boolean;
    } | null;
    activePromo?: any;
    effectivePrice?: number;
    vendor: {
      id: string;
      storeName: string;
      slug: string;
      sellerType?: string;
      isRegisteredBusiness?: boolean;
      isTrustedSeller?: boolean;
      verificationTier?: number;
      brandColor?: string | null;
      whatsapp?: string | null;
      websiteUrl?: string | null;
      logo?: string | null;
      storeDescription?: string | null;
      campus?: { name: string; city: string; slug: string };
    };
  };
}

export function ProductInteractiveView({ product }: ProductInteractiveViewProps) {
  const { addItem } = useCart();
  const { toggleSave, isSaved } = useWishlist();
  const isFavorite = isSaved(product.id);

  const [selectedImageIndex, setSelectedImageIndex] = React.useState(0);
  const [viewMode, setViewMode] = React.useState<"photo" | "3d">("photo");
  const [quantity, setQuantity] = React.useState(1);
  const [showBagModal, setShowBagModal] = React.useState(false);
  const [addedSuccess, setAddedSuccess] = React.useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = React.useState(false);

  // Active promo state with dynamic client-reversion on countdown expiry
  const initialPromo = product.promo || (product as any).activePromo || null;
  const [activePromo, setActivePromo] = React.useState(initialPromo);

  React.useEffect(() => {
    setActivePromo(product.promo || (product as any).activePromo || null);
  }, [product.promo, (product as any).activePromo]);

  // Record product view once per browser session (excludes bots & RSC prefetches)
  React.useEffect(() => {
    if (!product.id || typeof window === "undefined") return;
    const key = `viewed_product_${product.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch(`/api/products/${product.id}/view`, { method: "POST", keepalive: true }).catch(() => {});
  }, [product.id]);

  const maxStock = Math.max(1, product.stock);

  const handleQuantityChange = (val: number) => {
    if (isNaN(val)) return;
    const clamped = Math.max(1, Math.min(maxStock, val));
    setQuantity(clamped);
  };

  const images = product.images.length > 0
    ? product.images.map((img) => img.url)
    : ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80"];

  const currentImage = images[selectedImageIndex] || images[0];

  const currentPrice = activePromo
    ? activePromo.promoPrice
    : (product.effectivePrice ?? product.price);

  const displayOriginalPrice = activePromo
    ? product.price
    : product.comparePrice && product.comparePrice > product.price
    ? product.comparePrice
    : null;

  const discountPercent = activePromo
    ? activePromo.discountPercent
    : product.comparePrice && product.comparePrice > product.price
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : null;

  const conditionLabels: Record<string, string> = {
    NEW: "Brand New",
    USED_LIKE_NEW: "Used - Like New",
    USED_GOOD: "Used - Good Condition",
    USED_FAIR: "Used - Fair Condition",
  };

  const handleAddToCart = async () => {
    setAddedSuccess(true);
    const added = await addItem({
      id: product.id,
      title: product.title,
      slug: product.slug,
      price: currentPrice,
      image: currentImage,
      quantity,
      condition: conditionLabels[product.condition] || product.condition,
      vendor: {
        id: product.vendor.id,
        storeName: product.vendor.storeName,
        slug: product.vendor.slug,
        whatsapp: product.vendor.whatsapp || undefined,
        campus: product.vendor.campus || undefined,
        sellerType: product.vendor.sellerType,
        verificationTier: product.vendor.verificationTier,
        isTrustedSeller: product.vendor.isTrustedSeller,
        isRegisteredBusiness: product.vendor.isRegisteredBusiness,
      },
    });

    if (!added) {
      setAddedSuccess(false);
      return;
    }

    setShowBagModal(true);
    setTimeout(() => setAddedSuccess(false), 3000);
  };

  const handleToggleWishlist = async () => {
    await toggleSave({
      id: product.id,
      title: product.title,
      slug: product.slug,
      price: currentPrice,
      comparePrice: displayOriginalPrice,
      image: currentImage,
      condition: conditionLabels[product.condition] || product.condition,
      categoryName: product.category.name,
      vendorId: product.vendor.id,
      vendorName: product.vendor.storeName,
      vendorSlug: product.vendor.slug,
      vendorWhatsApp: product.vendor.whatsapp || undefined,
      vendorCampus: product.vendor.campus?.name,
    });
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      alert("Product link copied to clipboard!");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      {/* Optional Google Model Viewer Script for 3D glb models */}
      {product.model3dUrl && (
        <Script
          type="module"
          src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.4.0/model-viewer.min.js"
          strategy="lazyOnload"
        />
      )}

      {/* LEFT: Image Gallery & 3D Viewer */}
      <div className="lg:col-span-7 space-y-4">
        {/* Switcher if 3D model exists */}
        {product.model3dUrl && (
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-neutral-100 w-fit text-xs font-bold">
            <button
              onClick={() => setViewMode("photo")}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                viewMode === "photo" ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500"
              }`}
            >
              Photos ({images.length})
            </button>
            <button
              onClick={() => setViewMode("3d")}
              className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                viewMode === "3d" ? "bg-emerald-600 text-white shadow-sm" : "text-neutral-500"
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              Interactive 3D View
            </button>
          </div>
        )}

        {/* Main Display Frame */}
        <div
          onClick={() => {
            if (viewMode === "photo") {
              setIsLightboxOpen(true);
            }
          }}
          className={`relative aspect-[4/5] sm:aspect-square w-full rounded-3xl overflow-hidden bg-neutral-100 border border-neutral-200/80 shadow-xs ${
            viewMode === "photo" ? "cursor-zoom-in group/mainimg" : ""
          }`}
        >
          {viewMode === "photo" ? (
            <>
              <Image
                src={currentImage}
                alt={product.title}
                fill
                priority
                className="object-cover object-center group-hover/mainimg:scale-105 transition-transform duration-500 ease-out"
              />
              {/* Expand / View Full Image Pill */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsLightboxOpen(true);
                }}
                className="absolute bottom-3.5 right-3.5 px-3 py-1.5 rounded-full bg-black/65 hover:bg-black/85 text-white backdrop-blur-md text-xs font-semibold flex items-center gap-1.5 shadow-md border border-white/20 transition-all hover:scale-105 active:scale-95 z-10 cursor-pointer"
                title="View full image in Lightbox"
                aria-label="View full image in Lightbox"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>View Full Image</span>
              </button>
            </>
          ) : (
            // Google Model Viewer Web Component
            <div className="w-full h-full flex items-center justify-center bg-neutral-900">
              {/* @ts-ignore */}
              <model-viewer
                src={product.model3dUrl}
                alt={product.title}
                auto-rotate
                camera-controls
                style={{ width: "100%", height: "100%" }}
              />
            </div>
          )}

          {/* Badges Overlay */}
          <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 flex flex-col items-start gap-1.5 z-10 max-w-[70%]">
            {activePromo ? (
              <>
                <Badge className="bg-rose-600 text-white font-black text-[10px] sm:text-xs px-2 sm:px-2.5 py-0.5 sm:py-1 shadow-md shrink-0 whitespace-nowrap">
                  -{activePromo.discountPercent}% OFF
                </Badge>
                {activePromo.label && (
                  <Badge className="bg-neutral-900/90 backdrop-blur-md text-white font-bold text-[9px] sm:text-[10px] shrink-0 whitespace-nowrap">
                    {activePromo.label}
                  </Badge>
                )}
              </>
            ) : (
              discountPercent && (
                <Badge variant="accent" className="font-extrabold text-[10px] sm:text-xs px-2 sm:px-2.5 py-0.5 sm:py-1 shadow-md shrink-0 whitespace-nowrap">
                  Save {discountPercent}%
                </Badge>
              )
            )}
            <Badge variant="dark" className="bg-black/75 backdrop-blur-md text-white text-[10px] sm:text-xs shrink-0 whitespace-nowrap">
              {conditionLabels[product.condition] || product.condition}
            </Badge>
          </div>

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={handleToggleWishlist}
            className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center transition-all z-10 ${
              isFavorite
                ? "bg-rose-50 text-rose-500 shadow-md ring-2 ring-rose-500/20"
                : "bg-white/90 backdrop-blur-md text-neutral-700 hover:text-rose-500 hover:bg-white shadow-xs"
            }`}
            aria-label="Save to wishlist"
          >
            <Heart className={`w-5 h-5 transition-transform active:scale-125 ${isFavorite ? "fill-rose-500" : ""}`} />
          </button>
        </div>

        {/* Thumbnail Strip */}
        {images.length > 1 && (
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedImageIndex(idx);
                  setViewMode("photo");
                }}
                className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${
                  selectedImageIndex === idx && viewMode === "photo"
                    ? "border-emerald-600 ring-2 ring-emerald-500/20 scale-105"
                    : "border-neutral-200 hover:border-neutral-300 opacity-70 hover:opacity-100"
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT: Product Details & Purchase Actions */}
      <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
        <div className="space-y-4">
          {/* Category & Campus Meta */}
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <Link
              href={`/shop?category=${product.category.slug}`}
              className="text-emerald-700 font-bold hover:underline"
            >
              {product.category.name}
            </Link>
            {product.vendor.campus && (
              <span className="flex items-center gap-1 font-medium text-neutral-600">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                {product.vendor.campus.name}
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight leading-tight">
            {product.title}
          </h1>

          {/* Promotional Deal Banner */}
          {activePromo && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border border-rose-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white font-black text-xs">
                  -{activePromo.discountPercent}% OFF
                </span>
                <span className="font-bold text-xs sm:text-sm text-neutral-900">
                  {activePromo.label || "Limited-Time Campus Deal"}
                </span>
              </div>
              <PromoCountdown
                endAt={activePromo.endAt}
                serverNow={activePromo.serverNow}
                onExpire={() => setActivePromo(null)}
              />
            </div>
          )}

          {/* Pricing & Stock Status */}
          <div className="p-4 rounded-2xl bg-neutral-50/80 border border-neutral-100 flex items-center justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-3xl font-extrabold ${
                    activePromo ? "text-rose-600" : "text-neutral-950"
                  }`}
                >
                  {formatNGN(currentPrice)}
                </span>
                {displayOriginalPrice && (
                  <span className="text-sm text-neutral-400 line-through">
                    {formatNGN(displayOriginalPrice)}
                  </span>
                )}
              </div>
              {activePromo ? (
                <p className="text-[11px] font-bold text-rose-600 mt-0.5">
                  Save {formatNGN(activePromo.savingsAmount)} during this promotion!
                </p>
              ) : (
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  On-campus payment & pickup &bull; Zero interstate delivery charge
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                  <Check className="w-3 h-3 shrink-0" /> In Stock ({product.stock})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                  Sold Out
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Product Overview
            </h3>
            <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Tags */}
          {product.tags && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {product.tags.split(",").map((t, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-medium bg-neutral-100 text-neutral-600 max-w-full truncate"
                >
                  #{t.trim()}
                </span>
              ))}
            </div>
          )}

          {/* Quantity Selector with Numeric Input & Steppers */}
          <div className="pt-2 space-y-1.5">
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold text-neutral-700">Quantity:</span>
              <div className="flex items-center border border-neutral-200 rounded-xl bg-white shadow-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity - 1)}
                  disabled={quantity <= 1}
                  className="w-10 h-10 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors font-bold text-base"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  max={maxStock}
                  value={quantity}
                  onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
                  className="w-14 h-10 text-center font-bold text-sm text-neutral-900 border-x border-neutral-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label="Item quantity"
                />
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity + 1)}
                  disabled={quantity >= maxStock}
                  className="w-10 h-10 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors font-bold text-base"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <span className="text-xs text-neutral-500">
                {product.stock > 0 ? (
                  <span>
                    ({product.stock} available in stock)
                  </span>
                ) : (
                  <span className="text-rose-500 font-semibold">Out of stock</span>
                )}
              </span>
            </div>
          </div>

          {/* Action Buttons: Add to Cart & WhatsApp */}
          <div className="pt-4 space-y-3">
            <div className="flex gap-3">
              <Button
                size="lg"
                onClick={handleAddToCart}
                disabled={product.stock <= 0}
                className="flex-1 h-12 rounded-2xl bg-neutral-950 hover:bg-neutral-800 text-white font-bold gap-2 text-sm shadow-md"
              >
                <ShoppingBag className="w-4 h-4" />
                {addedSuccess ? "Added to Bag! ✓" : "Add to Order Bag"}
              </Button>

              <button
                type="button"
                onClick={handleShare}
                className="w-12 h-12 rounded-2xl border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 transition-colors shadow-xs shrink-0"
                title="Share Item"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>

            {/* Direct WhatsApp Chat Action (with in-app fallback if unavailable) */}
            <div>
              {(() => {
                const whatsappUrl = buildWhatsAppUrl(
                  product.vendor.whatsapp,
                  `Hi ${product.vendor.storeName}, I'm interested in "${product.title}" (${formatNGN(currentPrice)}) on ọjà.`
                );
                if (whatsappUrl) {
                  return (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.01]"
                    >
                      <WhatsAppIcon className="w-4 h-4 text-white" />
                      <span>Chat Vendor on WhatsApp</span>
                    </a>
                  );
                }
                return (
                  <Link
                    href={`/messages?vendor=${product.vendor.id}&product=${product.id}`}
                    className="w-full h-12 rounded-2xl bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.01]"
                  >
                    <MessageSquare className="w-4 h-4 text-emerald-400" />
                    <span>Chat with Seller</span>
                  </Link>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Vendor Identity Card */}
        <div className="p-4 sm:p-5 rounded-3xl bg-neutral-50 border border-neutral-200/70 space-y-3 overflow-hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-2xl bg-white border border-neutral-200 overflow-hidden shadow-xs shrink-0">
                {product.vendor.logo ? (
                  <img src={product.vendor.logo} alt={product.vendor.storeName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-neutral-100 text-emerald-700 flex items-center justify-center font-bold text-lg">
                    {product.vendor.storeName[0]}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center min-w-0">
                  <h4
                    className="font-bold text-sm text-neutral-900 truncate"
                    title={product.vendor.storeName}
                  >
                    {product.vendor.storeName}
                  </h4>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {product.vendor.sellerType === "guest" ? (
                    <Badge className="bg-purple-50 text-purple-800 border-purple-200 text-[10px] font-semibold shrink-0">
                      Non-Student Vendor
                    </Badge>
                  ) : (
                    <Badge className="bg-neutral-100 text-neutral-800 border-neutral-200/80 text-[10px] font-semibold shadow-2xs shrink-0">
                      Student Vendor
                    </Badge>
                  )}
                  {product.vendor.isRegisteredBusiness && (
                    <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-[10px] font-bold shrink-0">
                      Registered Business
                    </Badge>
                  )}
                  {product.vendor.isTrustedSeller && (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-bold shrink-0">
                      ★ Trusted Seller
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-neutral-500 flex items-center gap-1 min-w-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    {product.vendor.sellerType === "guest"
                      ? "Verified Off-Campus Merchant • Safe Meetup Point Fulfillment"
                      : "Verified University Student Vendor"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(() => {
                const safeWebsiteUrl = buildSafeWebsiteUrl(product.vendor.websiteUrl);
                if (!safeWebsiteUrl) return null;
                return (
                  <a
                    href={safeWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs font-semibold rounded-xl whitespace-nowrap shadow-xs hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 gap-1.5"
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Website</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </Button>
                  </a>
                );
              })()}
              <Link href={`/store/${product.vendor.slug}`}>
                <Button variant="outline" size="sm" className="text-xs font-semibold rounded-xl whitespace-nowrap shadow-xs hover:bg-neutral-100">
                  Storefront
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-200/60 text-[11px] text-neutral-500">
            <span className="flex items-center gap-1 min-w-0 truncate">
              <Truck className="w-3 h-3 text-emerald-600 shrink-0" /> <span className="truncate">Campus pickup point</span>
            </span>
            <span className="flex items-center gap-1 min-w-0 truncate">
              <RotateCcw className="w-3 h-3 text-emerald-600 shrink-0" /> <span className="truncate">Inspect before payment</span>
            </span>
          </div>
        </div>
      </div>

      {/* Added to Bag Interactive Modal */}
      {showBagModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in-50">
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-2xl max-w-md w-full p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2 text-emerald-700">
                <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200/60">
                  <Check className="w-4 h-4 text-emerald-700" />
                </div>
                <h3 className="font-extrabold text-base text-neutral-900">
                  Added to Order Bag
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBagModal(false)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Item Preview */}
            <div className="flex gap-4 p-3 rounded-2xl bg-neutral-50 border border-neutral-100">
              <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-neutral-200 shrink-0">
                <Image
                  src={currentImage}
                  alt={product.title}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-xs text-neutral-900 line-clamp-1">
                  {product.title}
                </h4>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Quantity: <span className="font-bold text-neutral-800">{quantity}</span> × {formatNGN(product.price)}
                </p>
                <p className="text-xs font-black text-emerald-700 mt-1">
                  Subtotal: {formatNGN(product.price * quantity)}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <Link href="/cart" className="block">
                <Button className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2">
                  <ShoppingBag className="w-4 h-4" />
                  <span>View Order Bag & Checkout</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <button
                type="button"
                onClick={() => setShowBagModal(false)}
                className="w-full py-2.5 text-xs font-bold text-neutral-600 hover:text-neutral-900 text-center transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {isLightboxOpen && (
        <ProductImageLightbox
          images={
            product.images && product.images.length > 0
              ? product.images
              : [{ url: currentImage }]
          }
          initialIndex={selectedImageIndex}
          title={product.title}
          price={product.price}
          condition={conditionLabels[product.condition] || product.condition}
          onClose={() => setIsLightboxOpen(false)}
        />
      )}
    </div>
  );
}
