"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Sparkles,
  Megaphone,
  Layout,
  Flame,
  Eye,
  Monitor,
  Smartphone,
  ArrowRight,
  RotateCcw,
  Truck,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  ImageIcon,
  UploadCloud,
  Loader2,
  AlertCircle,
  Store,
  Globe,
  MessageCircle,
  Plus,
  Trash2,
  FileText,
  ExternalLink,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SiteLogo } from "@/components/common/SiteLogo";
import { FlashSaleCountdown } from "@/components/marketplace/FlashSaleCountdown";
import { DEFAULT_SITE_LOGO_URL } from "@/lib/branding";
import {
  DEFAULT_HELP_FAQS,
  DEFAULT_SHOP_HERO_SLIDES,
  DEFAULT_SITE_CMS,
  DEFAULT_TRUST_PILLARS,
  isCmsFlagEnabled,
  mergeSiteCms,
  parseBullets,
  parseHelpFaqs,
  parseShopHeroSlides,
  parseTrustPillars,
  type HelpFaqCategory,
  type HelpFaqItem,
  type ShopHeroSlide,
  type SiteCmsConfig,
  type TrustPillar,
} from "@/lib/cms";

interface Props {
  initialSettings: Record<string, string>;
}

type CmsTab = "all" | "branding" | "homepage" | "promos" | "pages" | "footer";

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-emerald-600" : "bg-neutral-700"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-1"
          }`}
        />
      </button>
      <span className="text-[11px] font-bold text-neutral-300">{label}</span>
    </label>
  );
}

export function HomepageCmsEditor({ initialSettings }: Props) {
  const initialMerged = mergeSiteCms(initialSettings);

  const [formData, setFormData] = useState<SiteCmsConfig>(initialMerged);
  const [shopSlides, setShopSlides] = useState<ShopHeroSlide[]>(() =>
    parseShopHeroSlides(initialMerged.shop_hero_slides_json)
  );
  const [trustPillars, setTrustPillars] = useState<TrustPillar[]>(() =>
    parseTrustPillars(initialMerged.trust_pillars_json)
  );
  const [helpFaqs, setHelpFaqs] = useState<HelpFaqItem[]>(() =>
    parseHelpFaqs(initialMerged.help_faqs_json)
  );

  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [activeTab, setActiveTab] = useState<CmsTab>("all");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<number | null>(
    null
  );
  const [uploadingFounderPhoto, setUploadingFounderPhoto] = useState(false);
  const [uploadingAboutImg, setUploadingAboutImg] = useState<string | null>(
    null
  );
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const updateField = <K extends keyof SiteCmsConfig>(
    key: K,
    val: SiteCmsConfig[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
    setHasChanges(true);
    setSuccess(false);
    setErrorMsg(null);
  };

  const updateFlag = (key: keyof SiteCmsConfig, enabled: boolean) => {
    updateField(key, enabled ? "true" : "false");
  };

  const updateSlide = (
    idx: number,
    patch: Partial<ShopHeroSlide>
  ) => {
    setShopSlides((prev) => {
      const next = prev.map((s, i) => (i === idx ? { ...s, ...patch } : s));
      setFormData((f) => ({
        ...f,
        shop_hero_slides_json: JSON.stringify(next),
      }));
      return next;
    });
    setHasChanges(true);
    setSuccess(false);
  };

  const addShopSlide = () => {
    setShopSlides((prev) => {
      const next = [
        ...prev,
        {
          id: `slide-${Date.now()}`,
          title: "Campus Deals",
          subtitle: "Verified Student Offers",
          image: DEFAULT_SHOP_HERO_SLIDES[0].image,
        },
      ];
      setFormData((f) => ({
        ...f,
        shop_hero_slides_json: JSON.stringify(next),
      }));
      return next;
    });
    setHasChanges(true);
  };

  const removeShopSlide = (idx: number) => {
    setShopSlides((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== idx);
      setFormData((f) => ({
        ...f,
        shop_hero_slides_json: JSON.stringify(next),
      }));
      return next;
    });
    setHasChanges(true);
  };

  const updateTrustPillar = (idx: number, patch: Partial<TrustPillar>) => {
    setTrustPillars((prev) => {
      const next = prev.map((p, i) => (i === idx ? { ...p, ...patch } : p));
      setFormData((f) => ({
        ...f,
        trust_pillars_json: JSON.stringify(next),
      }));
      return next;
    });
    setHasChanges(true);
    setSuccess(false);
  };

  const handleLogoFileUpload = async (file: File) => {
    setLogoUploadError(null);
    if (!file.type.startsWith("image/")) {
      setLogoUploadError(
        "Please select a valid image file (PNG, WEBP, SVG, or JPG)."
      );
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setLogoUploadError("Logo image must be smaller than 4 MB.");
      return;
    }

    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || "Failed to upload logo image");
      }
      updateField("site_logo_url", data.url);
    } catch (err: any) {
      setLogoUploadError(err?.message || "Failed to upload logo");
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const handleSlideImageUpload = async (idx: number, file: File) => {
    if (!file.type.startsWith("image/")) return;
    setUploadingSlideIdx(idx);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data?.url) {
        updateSlide(idx, { image: data.url });
      }
    } catch (err) {
      console.error("Slide upload failed:", err);
    } finally {
      setUploadingSlideIdx(null);
    }
  };

  const handleFounderPhotoUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setUploadingFounderPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data?.url) {
        updateField("about_founder_photo", data.url);
      }
    } catch (err) {
      console.error("Founder photo upload failed:", err);
    } finally {
      setUploadingFounderPhoto(false);
    }
  };

  const handleAboutImageUpload = async (
    key: "about_hero_image_1" | "about_hero_image_2" | "about_values_image",
    file: File
  ) => {
    if (!file.type.startsWith("image/")) return;
    setUploadingAboutImg(key);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data?.url) {
        updateField(key, data.url);
      }
    } catch (err) {
      console.error("About photo upload failed:", err);
    } finally {
      setUploadingAboutImg(null);
    }
  };

  const updateHelpFaq = (idx: number, patch: Partial<HelpFaqItem>) => {
    setHelpFaqs((prev) => {
      const next = prev.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      );
      setFormData((f) => ({
        ...f,
        help_faqs_json: JSON.stringify(next),
      }));
      return next;
    });
    setHasChanges(true);
    setSuccess(false);
  };

  const addHelpFaq = () => {
    setHelpFaqs((prev) => {
      const next: HelpFaqItem[] = [
        ...prev,
        {
          id: `faq-${Date.now()}`,
          category: "buying",
          question: "New Frequently Asked Question",
          answer: "Provide a clear, helpful answer for students or vendors.",
        },
      ];
      setFormData((f) => ({
        ...f,
        help_faqs_json: JSON.stringify(next),
      }));
      return next;
    });
    setHasChanges(true);
  };

  const removeHelpFaq = (idx: number) => {
    setHelpFaqs((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      setFormData((f) => ({
        ...f,
        help_faqs_json: JSON.stringify(next),
      }));
      return next;
    });
    setHasChanges(true);
  };

  const handleReset = () => {
    if (!confirm("Reset all CMS fields to their built-in defaults?")) return;
    setFormData({ ...DEFAULT_SITE_CMS });
    setShopSlides([...DEFAULT_SHOP_HERO_SLIDES]);
    setTrustPillars([...DEFAULT_TRUST_PILLARS]);
    setHelpFaqs([...DEFAULT_HELP_FAQS]);
    setHasChanges(true);
    setSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setErrorMsg(null);

    const payload: SiteCmsConfig = {
      ...formData,
      shop_hero_slides_json: JSON.stringify(shopSlides),
      trust_pillars_json: JSON.stringify(trustPillars),
      help_faqs_json: JSON.stringify(helpFaqs),
    };

    try {
      const res = await fetch("/api/admin/cms/homepage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to publish CMS changes");
      }
      setSuccess(true);
      setHasChanges(false);
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error saving CMS settings");
    } finally {
      setSaving(false);
    }
  };

  const announcementPresets = [
    "Semester Rush Deals: Up to 40% Off Textbooks & Gadgets",
    "Free On-Campus Pickup Points at UNILAG, UI & OAU!",
    "New Vendors: Register your verified student store today!",
    "Flash Sale Live: Verified Student Thrift Drops Starting at ₦2,500",
  ];

  const tabs: Array<{ id: CmsTab; label: string; icon: any }> = [
    { id: "all", label: "All Sections", icon: Layout },
    { id: "branding", label: "Branding, SEO & Top Bar", icon: Globe },
    { id: "homepage", label: "Homepage Hero & Layout", icon: Sparkles },
    { id: "promos", label: "Promos & Banners", icon: Flame },
    { id: "pages", label: "Shop, Vendors, About & Help", icon: Store },
    { id: "footer", label: "Footer, WhatsApp & Trust", icon: MessageCircle },
  ];

  const sellerBulletsPreview = parseBullets(formData.seller_promo_bullets);
  const ambassadorBulletsPreview = parseBullets(
    formData.ambassador_promo_bullets
  );

  return (
    <div className="space-y-6 pb-20">
      {/* Quick Navigation & Connected Pages Map */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-neutral-900 border border-neutral-800">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-neutral-400 uppercase tracking-wider mr-1">
            Connected Live Routes:
          </span>
          {[
            { label: "Homepage", href: "/" },
            { label: "Shop", href: "/shop" },
            { label: "Vendors", href: "/vendors" },
            { label: "Campuses", href: "/campuses" },
            { label: "About", href: "/about" },
            { label: "Help", href: "/help" },
          ].map((route) => (
            <Link
              key={route.href}
              href={route.href}
              target="_blank"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-emerald-500/50 text-neutral-300 hover:text-white font-semibold transition-colors"
            >
              <span>{route.label}</span>
              <ExternalLink className="w-3 h-3 text-emerald-400" />
            </Link>
          ))}
        </div>

        <Link
          href="/admin/cms/pages"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 hover:bg-emerald-950 text-xs font-bold transition-colors"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Edit Legal &amp; Custom Pages (Terms, Privacy, Safety, FAQ)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Top Sticky Editor Control Bar */}
      <div className="sticky top-0 z-30 bg-neutral-900/95 backdrop-blur-md border border-neutral-800 rounded-2xl p-3 sm:p-4 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/40"
                    : "bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Device Toggle & Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 justify-end">
          <div className="hidden sm:flex items-center bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs">
            <button
              type="button"
              onClick={() => setPreviewDevice("desktop")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-colors ${
                previewDevice === "desktop"
                  ? "bg-neutral-800 text-white shadow-xs"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
              title="Desktop Live Preview"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("mobile")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-colors ${
                previewDevice === "mobile"
                  ? "bg-neutral-800 text-white shadow-xs"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
              title="Mobile Live Preview"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Mobile</span>
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="text-xs text-neutral-300 hover:text-white border-neutral-700 hover:bg-neutral-800 rounded-xl gap-1"
            title="Reset all fields to default values"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            size="sm"
            className={`font-bold text-xs px-4 rounded-xl gap-1.5 shadow-md transition-all ${
              hasChanges
                ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                : "bg-emerald-600 hover:bg-emerald-500 text-white"
            }`}
          >
            {saving ? (
              <span>Publishing...</span>
            ) : success ? (
              <>
                <Check className="w-4 h-4" />
                <span>Published!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Publish Changes</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-12">
        {/* ========================================================= */}
        {/* SECTION 1: BRANDING, GLOBAL SEO & ANNOUNCEMENT BAR        */}
        {/* ========================================================= */}
        {(activeTab === "all" || activeTab === "branding") && (
          <div className="space-y-8">
            {/* 1A. SITE LOGO & BRANDING */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    Site Logo, Global Identity &amp; SEO
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Connected to the global navbar, footer, browser tab title, favicon, search metadata, and safety contact info.
                  </p>
                </div>
                <Badge className="bg-neutral-800 text-neutral-300 border-neutral-700 text-[10px]">
                  Global Site-Wide
                </Badge>
              </div>

              {/* LIVE HEADER & DARK SURFACE PREVIEW */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border-2 border-dashed border-emerald-500/40 p-4 bg-white space-y-2 shadow-md">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                    Live Navbar Preview (Light Header)
                  </span>
                  <div className="flex items-center justify-between border border-neutral-100 rounded-xl px-4 py-2.5 bg-white">
                    <SiteLogo
                      src={formData.site_logo_url}
                      size="md"
                      showTagline={true}
                    />
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-neutral-400">
                      <span>Home</span>
                      <span>Shop</span>
                      <span>Vendors</span>
                    </div>
                  </div>
                </div>

                <div
                  data-preserve-dark="true"
                  className="rounded-2xl border-2 border-dashed border-neutral-700 p-4 bg-neutral-950 space-y-2 shadow-md"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Dark Surface Preview (Admin / Dark Banners)
                  </span>
                  <div className="flex items-center justify-between border border-neutral-800 rounded-xl px-4 py-2.5 bg-neutral-900">
                    <SiteLogo
                      src={formData.site_logo_url}
                      size="sm"
                      onDark={true}
                    />
                    <span className="text-[11px] font-bold text-emerald-400">
                      Admin CMS
                    </span>
                  </div>
                </div>
              </div>

              {/* LOGO UPLOAD & SEO FORM */}
              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-5">
                {logoUploadError && (
                  <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{logoUploadError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/webp,image/svg+xml,image/jpeg,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleLogoFileUpload(file);
                    }}
                    className="hidden"
                  />

                  <Button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-2 rounded-xl"
                  >
                    {uploadingLogo ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading Logo...</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="w-4 h-4" />
                        <span>Upload New Logo Image</span>
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      updateField("site_logo_url", DEFAULT_SITE_LOGO_URL)
                    }
                    className="text-xs text-neutral-300 hover:text-white border-neutral-700 hover:bg-neutral-800 rounded-xl gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset to Default Logo</span>
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Logo Image URL</span>
                  </label>
                  <input
                    type="text"
                    value={formData.site_logo_url}
                    onChange={(e) =>
                      updateField("site_logo_url", e.target.value)
                    }
                    placeholder="/images/logo.png or https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-800">
                  <div>
                    <label className="text-xs font-bold text-neutral-200 block mb-1">
                      Platform / Brand Name
                    </label>
                    <input
                      type="text"
                      value={formData.site_name}
                      onChange={(e) => updateField("site_name", e.target.value)}
                      className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-neutral-200 block mb-1">
                      Official Support Email
                    </label>
                    <input
                      type="email"
                      value={formData.support_email}
                      onChange={(e) =>
                        updateField("support_email", e.target.value)
                      }
                      className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-neutral-200 block mb-1">
                      Support / Helpline Phone
                    </label>
                    <input
                      type="text"
                      value={formData.support_phone}
                      onChange={(e) =>
                        updateField("support_phone", e.target.value)
                      }
                      className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-neutral-200 block mb-1">
                      Global SEO Meta Title
                    </label>
                    <input
                      type="text"
                      value={formData.seo_meta_title}
                      onChange={(e) =>
                        updateField("seo_meta_title", e.target.value)
                      }
                      className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-neutral-200 block mb-1">
                      Global SEO Meta Description
                    </label>
                    <input
                      type="text"
                      value={formData.seo_meta_description}
                      onChange={(e) =>
                        updateField("seo_meta_description", e.target.value)
                      }
                      className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 1B. TOP ANNOUNCEMENT BAR */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                    Top Announcement Bar (Global Ticker)
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Displayed across the top of all public pages. Toggle visibility or customize every slot.
                  </p>
                </div>
                <ToggleSwitch
                  checked={isCmsFlagEnabled(formData.announcement_enabled, true)}
                  onChange={(v) => updateFlag("announcement_enabled", v)}
                  label={
                    isCmsFlagEnabled(formData.announcement_enabled, true)
                      ? "Visible"
                      : "Hidden"
                  }
                />
              </div>

              {/* LIVE PREVIEW CONTAINER */}
              <div
                data-preserve-dark="true"
                className="rounded-2xl border-2 border-dashed border-amber-500/40 p-1.5 bg-neutral-950/80 shadow-md"
              >
                <div className="bg-neutral-900 text-white text-xs py-2.5 px-4 rounded-xl flex items-center justify-between overflow-hidden shadow-inner">
                  <div className="flex items-center gap-6 text-neutral-300 overflow-hidden">
                    {formData.announcement_left_text && (
                      <span className="hidden md:flex items-center gap-1.5 shrink-0">
                        <Truck className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{formData.announcement_left_text}</span>
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 text-amber-300 font-semibold truncate">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">
                        {formData.announcement_bar}
                      </span>
                    </span>
                    {formData.announcement_right_text && (
                      <span className="hidden lg:flex items-center gap-1.5 shrink-0 text-neutral-400">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{formData.announcement_right_text}</span>
                      </span>
                    )}
                  </div>
                  {formData.announcement_cta_label && (
                    <div className="shrink-0 text-white font-semibold text-xs ml-3 pl-3 border-l border-neutral-800">
                      <span>{formData.announcement_cta_label} &rarr;</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
                <div>
                  <label className="text-xs font-bold text-neutral-200 block mb-1">
                    Main Ticker Highlight Text
                  </label>
                  <input
                    type="text"
                    value={formData.announcement_bar}
                    onChange={(e) =>
                      updateField("announcement_bar", e.target.value)
                    }
                    className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Left Trust Label
                    </label>
                    <input
                      type="text"
                      value={formData.announcement_left_text}
                      onChange={(e) =>
                        updateField("announcement_left_text", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Right Trust Label
                    </label>
                    <input
                      type="text"
                      value={formData.announcement_right_text}
                      onChange={(e) =>
                        updateField("announcement_right_text", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Right CTA Label
                    </label>
                    <input
                      type="text"
                      value={formData.announcement_cta_label}
                      onChange={(e) =>
                        updateField("announcement_cta_label", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Right CTA Link
                    </label>
                    <input
                      type="text"
                      value={formData.announcement_cta_href}
                      onChange={(e) =>
                        updateField("announcement_cta_href", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-neutral-400 block mb-1.5">
                    Quick Preset Suggestions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {announcementPresets.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => updateField("announcement_bar", preset)}
                        className="text-[10px] text-neutral-300 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-500/50 rounded-lg px-2.5 py-1 text-left transition-colors truncate max-w-md"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SECTION 2: HOMEPAGE HERO & SECTION VISIBILITY / HEADINGS  */}
        {/* ========================================================= */}
        {(activeTab === "all" || activeTab === "homepage") && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  Homepage Hero Banner (Desktop &amp; Mobile Sliders)
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Updates the primary flagship hero slide across both desktop and mobile homepages.
                </p>
              </div>
              <Link
                href="/"
                target="_blank"
                className="text-xs text-emerald-400 hover:underline font-semibold flex items-center gap-1"
              >
                <span>Open Homepage</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* LIVE HERO REPLICA CONTAINER */}
            <div
              data-preserve-dark="true"
              className={`rounded-3xl border-2 border-dashed border-emerald-500/40 p-2 bg-neutral-950/90 shadow-xl transition-all ${
                previewDevice === "mobile" ? "max-w-md mx-auto" : "w-full"
              }`}
            >
              {previewDevice === "desktop" ? (
                <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950 border border-neutral-800/80 p-8 sm:p-10 text-white min-h-[320px] flex items-center">
                  <div className="absolute right-10 top-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-gradient-to-tr from-emerald-500/20 via-teal-400/10 to-transparent blur-2xl pointer-events-none" />
                  <div className="relative z-10 max-w-xl space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <span>{formData.hero_badge}</span>
                    </div>
                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
                      {formData.hero_title}
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-lg">
                      {formData.hero_subtitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <span className="inline-flex items-center bg-emerald-500 text-white font-bold text-xs px-5 h-9 rounded-xl shadow-md">
                        {formData.hero_cta_text} &rarr;
                      </span>
                      <span className="inline-flex items-center border border-neutral-700 text-neutral-200 text-xs font-semibold px-4 h-9 rounded-xl">
                        {formData.hero_secondary_cta_text}
                      </span>
                    </div>
                  </div>
                  <div className="hidden md:flex flex-col items-center justify-center absolute right-12 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
                    <div className="w-40 h-40 rounded-full bg-gradient-to-tr from-emerald-500/30 to-teal-400/20 border border-emerald-400/30 flex items-center justify-center relative shadow-2xl">
                      <ShoppingBag className="w-14 h-14 text-emerald-300" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-800 p-4 space-y-3.5 text-white">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-[11px] text-neutral-400">
                      🔍 What are you looking for?
                    </div>
                    <div className="w-8 h-8 rounded-xl bg-neutral-800 flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400" />
                    </div>
                  </div>
                  <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-neutral-950 border border-emerald-500/30 p-4 space-y-2">
                    <span className="text-[10px] font-bold text-emerald-400 block uppercase tracking-wider">
                      {formData.hero_badge}
                    </span>
                    <h3 className="text-base font-extrabold text-white leading-snug">
                      {formData.hero_title}
                    </h3>
                    <p className="text-[11px] text-neutral-300 line-clamp-2">
                      {formData.hero_subtitle}
                    </p>
                    <div className="pt-2">
                      <span className="inline-block px-3 py-1 rounded-lg bg-emerald-500 text-white font-bold text-[10px]">
                        {formData.hero_cta_text}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* HERO INPUTS */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-neutral-200 block mb-1">
                    Hero Badge Pill Tag
                  </label>
                  <input
                    type="text"
                    value={formData.hero_badge}
                    onChange={(e) => updateField("hero_badge", e.target.value)}
                    className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-200 block mb-1">
                    Main Hero Headline
                  </label>
                  <input
                    type="text"
                    value={formData.hero_title}
                    onChange={(e) => updateField("hero_title", e.target.value)}
                    className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-200 block mb-1">
                  Hero Subtitle &amp; Supporting Copy
                </label>
                <textarea
                  rows={2}
                  value={formData.hero_subtitle}
                  onChange={(e) => updateField("hero_subtitle", e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Primary CTA Label
                  </label>
                  <input
                    type="text"
                    value={formData.hero_cta_text}
                    onChange={(e) =>
                      updateField("hero_cta_text", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Primary CTA Link
                  </label>
                  <input
                    type="text"
                    value={formData.hero_cta_href}
                    onChange={(e) =>
                      updateField("hero_cta_href", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Secondary CTA Label
                  </label>
                  <input
                    type="text"
                    value={formData.hero_secondary_cta_text}
                    onChange={(e) =>
                      updateField("hero_secondary_cta_text", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Secondary CTA Link
                  </label>
                  <input
                    type="text"
                    value={formData.hero_secondary_cta_href}
                    onChange={(e) =>
                      updateField("hero_secondary_cta_href", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* HOMEPAGE SECTION VISIBILITY & HEADINGS */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Homepage Sections Visibility &amp; Headings
                </h3>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Show or hide individual homepage blocks and customize their headings on both desktop and mobile.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Categories Section */}
                <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Categories Grid
                    </span>
                    <ToggleSwitch
                      checked={isCmsFlagEnabled(
                        formData.home_show_categories,
                        true
                      )}
                      onChange={(v) => updateFlag("home_show_categories", v)}
                      label={
                        isCmsFlagEnabled(formData.home_show_categories, true)
                          ? "On"
                          : "Off"
                      }
                    />
                  </div>
                  <input
                    type="text"
                    value={formData.home_categories_title}
                    onChange={(e) =>
                      updateField("home_categories_title", e.target.value)
                    }
                    placeholder="Section title"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={formData.home_categories_subtitle}
                    onChange={(e) =>
                      updateField("home_categories_subtitle", e.target.value)
                    }
                    placeholder="Section subtitle"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* New Arrivals / Recommended Section */}
                <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      New Arrivals / Recommended
                    </span>
                    <ToggleSwitch
                      checked={isCmsFlagEnabled(
                        formData.home_show_new_arrivals,
                        true
                      )}
                      onChange={(v) => updateFlag("home_show_new_arrivals", v)}
                      label={
                        isCmsFlagEnabled(formData.home_show_new_arrivals, true)
                          ? "On"
                          : "Off"
                      }
                    />
                  </div>
                  <input
                    type="text"
                    value={formData.home_new_arrivals_title}
                    onChange={(e) =>
                      updateField("home_new_arrivals_title", e.target.value)
                    }
                    placeholder="Desktop heading (e.g. New Arrivals)"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={formData.home_recommended_title}
                    onChange={(e) =>
                      updateField("home_recommended_title", e.target.value)
                    }
                    placeholder="Mobile heading (e.g. Recommended For You)"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={formData.home_new_arrivals_badge}
                    onChange={(e) =>
                      updateField("home_new_arrivals_badge", e.target.value)
                    }
                    placeholder="Eyebrow badge"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Featured Vendors Section */}
                <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Featured Campus Stores
                    </span>
                    <ToggleSwitch
                      checked={isCmsFlagEnabled(
                        formData.home_show_featured_vendors,
                        true
                      )}
                      onChange={(v) =>
                        updateFlag("home_show_featured_vendors", v)
                      }
                      label={
                        isCmsFlagEnabled(
                          formData.home_show_featured_vendors,
                          true
                        )
                          ? "On"
                          : "Off"
                      }
                    />
                  </div>
                  <input
                    type="text"
                    value={formData.home_featured_vendors_title}
                    onChange={(e) =>
                      updateField("home_featured_vendors_title", e.target.value)
                    }
                    placeholder="Section title"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={formData.home_featured_vendors_subtitle}
                    onChange={(e) =>
                      updateField(
                        "home_featured_vendors_subtitle",
                        e.target.value
                      )
                    }
                    placeholder="Section subtitle"
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SECTION 3: PROMOS, FLASH SALE & COMMUNITY BANNERS         */}
        {/* ========================================================= */}
        {(activeTab === "all" || activeTab === "promos") && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
                Promotional Banners (Flash Sale, Seller Spotlight &amp; Ambassador Hub)
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Controls all three promotional banners across desktop and mobile homepages, including a live ticking countdown timer.
              </p>
            </div>

            {/* FLASH SALE BANNER */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-400" />
                  1. Flash Sale &amp; Countdown Banner
                </h3>
                <ToggleSwitch
                  checked={isCmsFlagEnabled(formData.home_show_flash_sale, true)}
                  onChange={(v) => updateFlag("home_show_flash_sale", v)}
                  label={
                    isCmsFlagEnabled(formData.home_show_flash_sale, true)
                      ? "Visible"
                      : "Hidden"
                  }
                />
              </div>

              <div
                data-preserve-dark="true"
                className="rounded-2xl border-2 border-dashed border-orange-500/40 p-2 bg-neutral-950/80"
              >
                <div className="rounded-xl bg-gradient-to-tr from-amber-600 via-orange-500 to-rose-500 text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 max-w-xl">
                    <span className="px-2.5 py-1 rounded-full bg-white/20 text-[10px] uppercase font-extrabold tracking-wider text-white inline-block">
                      {formData.flash_sale_badge}
                    </span>
                    <h4 className="text-xl sm:text-2xl font-black leading-tight">
                      {formData.flash_sale_title}
                    </h4>
                    <p className="text-xs text-amber-100">
                      {formData.flash_sale_subtitle}
                    </p>
                    <FlashSaleCountdown
                      endDate={formData.flash_sale_end_date}
                      compact
                    />
                  </div>
                  <div className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white text-neutral-950 font-bold text-xs shadow-md self-start md:self-center shrink-0">
                    <span>{formData.flash_sale_cta_text}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">
                    Flash Sale Badge
                  </label>
                  <input
                    type="text"
                    value={formData.flash_sale_badge}
                    onChange={(e) =>
                      updateField("flash_sale_badge", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">
                    Flash Sale Headline
                  </label>
                  <input
                    type="text"
                    value={formData.flash_sale_title}
                    onChange={(e) =>
                      updateField("flash_sale_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-300 flex items-center gap-1 mb-1">
                    <Calendar className="w-3.5 h-3.5 text-orange-400" />
                    Countdown End Date/Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={
                      formData.flash_sale_end_date
                        ? formData.flash_sale_end_date.slice(0, 16)
                        : ""
                    }
                    onChange={(e) =>
                      updateField("flash_sale_end_date", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-bold text-neutral-300 block mb-1">
                    Flash Sale Description
                  </label>
                  <input
                    type="text"
                    value={formData.flash_sale_subtitle}
                    onChange={(e) =>
                      updateField("flash_sale_subtitle", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={formData.flash_sale_cta_text}
                    onChange={(e) =>
                      updateField("flash_sale_cta_text", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">
                    CTA Link
                  </label>
                  <input
                    type="text"
                    value={formData.flash_sale_cta_href}
                    onChange={(e) =>
                      updateField("flash_sale_cta_href", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>
            </div>

            {/* DUAL COMMUNITY BANNERS: SELLER & AMBASSADOR */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 2. STUDENT SELLER SPOTLIGHT */}
              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    2. Student Seller Spotlight Banner
                  </h3>
                  <ToggleSwitch
                    checked={isCmsFlagEnabled(
                      formData.home_show_seller_promo,
                      true
                    )}
                    onChange={(v) => updateFlag("home_show_seller_promo", v)}
                    label={
                      isCmsFlagEnabled(formData.home_show_seller_promo, true)
                        ? "Visible"
                        : "Hidden"
                    }
                  />
                </div>

                <div
                  data-preserve-dark="true"
                  className="rounded-2xl border-2 border-dashed border-emerald-500/40 p-2 bg-neutral-950/80"
                >
                  <div className="rounded-xl bg-neutral-900 border border-neutral-800 text-white p-5 space-y-2.5">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold inline-block">
                      {formData.seller_promo_badge}
                    </span>
                    <h4 className="text-lg font-black leading-tight">
                      {formData.seller_promo_title}
                    </h4>
                    <p className="text-xs text-neutral-400 line-clamp-2">
                      {formData.seller_promo_subtitle}
                    </p>
                    <ul className="text-[11px] text-neutral-300 space-y-1">
                      {sellerBulletsPreview.slice(0, 3).map((b, idx) => (
                        <li key={idx} className="flex items-center gap-1.5">
                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2">
                      <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs">
                        {formData.seller_promo_cta_text} &rarr;
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        Badge Label
                      </label>
                      <input
                        type="text"
                        value={formData.seller_promo_badge}
                        onChange={(e) =>
                          updateField("seller_promo_badge", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        Headline
                      </label>
                      <input
                        type="text"
                        value={formData.seller_promo_title}
                        onChange={(e) =>
                          updateField("seller_promo_title", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Subtitle
                    </label>
                    <textarea
                      rows={2}
                      value={formData.seller_promo_subtitle}
                      onChange={(e) =>
                        updateField("seller_promo_subtitle", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Bullet Points (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={formData.seller_promo_bullets}
                      onChange={(e) =>
                        updateField("seller_promo_bullets", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        CTA Label
                      </label>
                      <input
                        type="text"
                        value={formData.seller_promo_cta_text}
                        onChange={(e) =>
                          updateField("seller_promo_cta_text", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        CTA Link
                      </label>
                      <input
                        type="text"
                        value={formData.seller_promo_cta_href}
                        onChange={(e) =>
                          updateField("seller_promo_cta_href", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. CAMPUS AMBASSADOR HUB BANNER */}
              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    3. Campus Ambassador Hub Banner
                  </h3>
                  <ToggleSwitch
                    checked={isCmsFlagEnabled(
                      formData.home_show_ambassador_promo,
                      true
                    )}
                    onChange={(v) =>
                      updateFlag("home_show_ambassador_promo", v)
                    }
                    label={
                      isCmsFlagEnabled(
                        formData.home_show_ambassador_promo,
                        true
                      )
                        ? "Visible"
                        : "Hidden"
                    }
                  />
                </div>

                <div
                  data-preserve-dark="true"
                  className="rounded-2xl border-2 border-dashed border-emerald-500/40 p-2 bg-neutral-950/80"
                >
                  <div className="rounded-xl bg-neutral-900 border border-neutral-800 text-white p-5 space-y-2.5">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold inline-block">
                      {formData.ambassador_promo_badge}
                    </span>
                    <h4 className="text-lg font-black leading-tight">
                      {formData.ambassador_promo_title}
                    </h4>
                    <p className="text-xs text-neutral-400 line-clamp-2">
                      {formData.ambassador_promo_subtitle}
                    </p>
                    <ul className="text-[11px] text-neutral-300 space-y-1">
                      {ambassadorBulletsPreview.slice(0, 3).map((b, idx) => (
                        <li key={idx} className="flex items-center gap-1.5">
                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2">
                      <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs">
                        {formData.ambassador_promo_cta_text} &rarr;
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        Badge Label
                      </label>
                      <input
                        type="text"
                        value={formData.ambassador_promo_badge}
                        onChange={(e) =>
                          updateField("ambassador_promo_badge", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        Headline
                      </label>
                      <input
                        type="text"
                        value={formData.ambassador_promo_title}
                        onChange={(e) =>
                          updateField("ambassador_promo_title", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Subtitle
                    </label>
                    <textarea
                      rows={2}
                      value={formData.ambassador_promo_subtitle}
                      onChange={(e) =>
                        updateField("ambassador_promo_subtitle", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1">
                      Bullet Points (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={formData.ambassador_promo_bullets}
                      onChange={(e) =>
                        updateField("ambassador_promo_bullets", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        CTA Label
                      </label>
                      <input
                        type="text"
                        value={formData.ambassador_promo_cta_text}
                        onChange={(e) =>
                          updateField(
                            "ambassador_promo_cta_text",
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1">
                        CTA Link
                      </label>
                      <input
                        type="text"
                        value={formData.ambassador_promo_cta_href}
                        onChange={(e) =>
                          updateField(
                            "ambassador_promo_cta_href",
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SECTION 4: MARKETPLACE PAGES (SHOP, VENDORS, CAMPUSES, ABOUT) */}
        {/* ========================================================= */}
        {(activeTab === "all" || activeTab === "pages") && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                Marketplace Pages Content (/shop, /vendors, /campuses, /about)
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Manage the hero sliders, headers, search placeholders, and calls-to-action on every public marketplace page.
              </p>
            </div>

            {/* 4A. SHOP PAGE & HERO SLIDES */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Store className="w-4 h-4 text-emerald-400" />
                    Shop Page (`/shop`)
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Controls the rotating Shop hero banner, Trending Campus Drops strip, and search input placeholder.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <ToggleSwitch
                    checked={isCmsFlagEnabled(formData.shop_show_hero, true)}
                    onChange={(v) => updateFlag("shop_show_hero", v)}
                    label="Show Hero Banner"
                  />
                  <ToggleSwitch
                    checked={isCmsFlagEnabled(formData.shop_show_trending, true)}
                    onChange={(v) => updateFlag("shop_show_trending", v)}
                    label="Show Trending Row"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Trending Section Heading
                  </label>
                  <input
                    type="text"
                    value={formData.shop_trending_title}
                    onChange={(e) =>
                      updateField("shop_trending_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Mobile Search Placeholder
                  </label>
                  <input
                    type="text"
                    value={formData.shop_search_placeholder}
                    onChange={(e) =>
                      updateField("shop_search_placeholder", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Shop Hero Slides Manager */}
              <div className="space-y-3 pt-2 border-t border-neutral-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-200">
                    Shop Hero Banner Slides ({shopSlides.length})
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={addShopSlide}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold gap-1 rounded-xl"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Slide
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {shopSlides.map((slide, idx) => (
                    <div
                      key={slide.id || idx}
                      className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-emerald-400">
                          Slide #{idx + 1}
                        </span>
                        {shopSlides.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeShopSlide(idx)}
                            className="text-xs text-neutral-400 hover:text-rose-400 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-neutral-400 block mb-1">
                            Big Title
                          </label>
                          <input
                            type="text"
                            value={slide.title}
                            onChange={(e) =>
                              updateSlide(idx, { title: e.target.value })
                            }
                            className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-neutral-400 block mb-1">
                            Subtitle
                          </label>
                          <input
                            type="text"
                            value={slide.subtitle}
                            onChange={(e) =>
                              updateSlide(idx, { subtitle: e.target.value })
                            }
                            className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold text-neutral-400 block">
                          Background Image URL or Upload
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={slide.image}
                            onChange={(e) =>
                              updateSlide(idx, { image: e.target.value })
                            }
                            className="flex-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                          />
                          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 cursor-pointer shrink-0">
                            {uploadingSlideIdx === idx ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <UploadCloud className="w-3.5 h-3.5" />
                            )}
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleSlideImageUpload(idx, f);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 4B. VENDORS & CAMPUSES PAGES */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    Vendors Directory (`/vendors`)
                  </h3>
                  <Link
                    href="/vendors"
                    target="_blank"
                    className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Header Title
                  </label>
                  <input
                    type="text"
                    value={formData.vendors_page_title}
                    onChange={(e) =>
                      updateField("vendors_page_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Header Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={formData.vendors_page_subtitle}
                    onChange={(e) =>
                      updateField("vendors_page_subtitle", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Seller CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={formData.vendors_page_cta_label}
                    onChange={(e) =>
                      updateField("vendors_page_cta_label", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    Campuses Hub (`/campuses`)
                  </h3>
                  <Link
                    href="/campuses"
                    target="_blank"
                    className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Header Title
                  </label>
                  <input
                    type="text"
                    value={formData.campuses_page_title}
                    onChange={(e) =>
                      updateField("campuses_page_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Header Subtitle
                  </label>
                  <textarea
                    rows={3}
                    value={formData.campuses_page_subtitle}
                    onChange={(e) =>
                      updateField("campuses_page_subtitle", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* 4C. ABOUT PAGE */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    About Page (`/about`) — Full 11-Section Story &amp; Trust Hub
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Controls Hero, Story, Mission, Vision, Community Impact, Meet the Founder, and CTA. Live platform stats auto-sync with your database.
                  </p>
                </div>
                <Link
                  href="/about"
                  target="_blank"
                  className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
                >
                  View Live <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              {/* Hero & Values */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Hero Badge Pill
                  </label>
                  <input
                    type="text"
                    value={formData.about_hero_badge}
                    onChange={(e) =>
                      updateField("about_hero_badge", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Why Choose Section Title
                  </label>
                  <input
                    type="text"
                    value={formData.about_values_title}
                    onChange={(e) =>
                      updateField("about_values_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    About Hero Headline
                  </label>
                  <input
                    type="text"
                    value={formData.about_hero_title}
                    onChange={(e) =>
                      updateField("about_hero_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    About Hero Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={formData.about_hero_subtitle}
                    onChange={(e) =>
                      updateField("about_hero_subtitle", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Story, Mission, Vision & Impact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-neutral-800">
                <div className="sm:col-span-2 space-y-2">
                  <label className="text-xs font-semibold text-neutral-300 block">
                    Our Story Headline &amp; Narrative (separate paragraphs with a blank line)
                  </label>
                  <input
                    type="text"
                    value={formData.about_story_title}
                    onChange={(e) =>
                      updateField("about_story_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                  <textarea
                    rows={4}
                    value={formData.about_story_body}
                    onChange={(e) =>
                      updateField("about_story_body", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-neutral-300 block">
                    Our Mission
                  </label>
                  <input
                    type="text"
                    value={formData.about_mission_title}
                    onChange={(e) =>
                      updateField("about_mission_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                  <textarea
                    rows={3}
                    value={formData.about_mission_body}
                    onChange={(e) =>
                      updateField("about_mission_body", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-neutral-300 block">
                    Our Vision for the Future
                  </label>
                  <input
                    type="text"
                    value={formData.about_vision_title}
                    onChange={(e) =>
                      updateField("about_vision_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                  <textarea
                    rows={3}
                    value={formData.about_vision_body}
                    onChange={(e) =>
                      updateField("about_vision_body", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="text-xs font-semibold text-neutral-300 block">
                    Community Impact Section
                  </label>
                  <input
                    type="text"
                    value={formData.about_impact_title}
                    onChange={(e) =>
                      updateField("about_impact_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                  <textarea
                    rows={2}
                    value={formData.about_impact_body}
                    onChange={(e) =>
                      updateField("about_impact_body", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Meet the Team / Founder */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      Meet the Team / Founder Section
                    </h4>
                    <p className="text-[11px] text-neutral-400">
                      Upload a founder headshot and customize the bio, or toggle off if you prefer to hide it.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={isCmsFlagEnabled(formData.about_show_team, true)}
                    onChange={(v) => updateFlag("about_show_team", v)}
                    label={
                      isCmsFlagEnabled(formData.about_show_team, true)
                        ? "Visible"
                        : "Hidden"
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-neutral-400 block mb-1">
                      Founder Name
                    </label>
                    <input
                      type="text"
                      value={formData.about_founder_name}
                      onChange={(e) =>
                        updateField("about_founder_name", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-neutral-400 block mb-1">
                      Founder Title / Role
                    </label>
                    <input
                      type="text"
                      value={formData.about_founder_role}
                      onChange={(e) =>
                        updateField("about_founder_role", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-neutral-400 block mb-1">
                      Founder Bio
                    </label>
                    <textarea
                      rows={2}
                      value={formData.about_founder_bio}
                      onChange={(e) =>
                        updateField("about_founder_bio", e.target.value)
                      }
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-[11px] font-semibold text-neutral-400 block">
                      Founder Photo URL or Upload (Optional — leaves monogram avatar if empty)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={formData.about_founder_photo}
                        onChange={(e) =>
                          updateField("about_founder_photo", e.target.value)
                        }
                        placeholder="https://... or upload photo"
                        className="flex-1 px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 cursor-pointer shrink-0">
                        {uploadingFounderPhoto ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5" />
                        )}
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFounderPhotoUpload(f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Editorial Photos & Hero Caption */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-white">
                    About Page Editorial Photos &amp; Hero Caption
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    Customize the 3 campus photographs and dark caption tile displayed on the redesigned About Us page.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        key: "about_hero_image_1",
                        label: "Hero Primary Photo (Left)",
                      },
                      {
                        key: "about_hero_image_2",
                        label: "Hero Secondary Photo (Top-Right)",
                      },
                      {
                        key: "about_values_image",
                        label: "Why Choose Ọjà Photo",
                      },
                    ] as const
                  ).map((imgField) => (
                    <div key={imgField.key} className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-neutral-400 block">
                        {imgField.label}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={formData[imgField.key]}
                          onChange={(e) =>
                            updateField(imgField.key, e.target.value)
                          }
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                        />
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-neutral-200 cursor-pointer shrink-0">
                          {uploadingAboutImg === imgField.key ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UploadCloud className="w-3.5 h-3.5" />
                          )}
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleAboutImageUpload(imgField.key, f);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="text-[11px] font-semibold text-neutral-400 block mb-1">
                      Hero Dark Tile Tag
                    </label>
                    <input
                      type="text"
                      value={formData.about_hero_caption_tag}
                      onChange={(e) =>
                        updateField("about_hero_caption_tag", e.target.value)
                      }
                      className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-neutral-400 block mb-1">
                      Hero Dark Tile Caption
                    </label>
                    <input
                      type="text"
                      value={formData.about_hero_caption_text}
                      onChange={(e) =>
                        updateField("about_hero_caption_text", e.target.value)
                      }
                      className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Bottom CTA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-800">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Bottom CTA Headline
                  </label>
                  <input
                    type="text"
                    value={formData.about_cta_title}
                    onChange={(e) =>
                      updateField("about_cta_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Bottom CTA Subtitle
                  </label>
                  <input
                    type="text"
                    value={formData.about_cta_subtitle}
                    onChange={(e) =>
                      updateField("about_cta_subtitle", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* 4D. HELP & SUPPORT CENTER (/help) */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Help &amp; Support Center (`/help`)
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Controls the Help Center hero, support response SLA, ticket form toggle, and all searchable FAQs. Add an optional banner notice via Content Pages → <code>/help</code>.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <ToggleSwitch
                    checked={isCmsFlagEnabled(
                      formData.help_show_ticket_form,
                      true
                    )}
                    onChange={(v) => updateFlag("help_show_ticket_form", v)}
                    label="Show Ticket Form"
                  />
                  <Link
                    href="/help"
                    target="_blank"
                    className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    View Live <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Help Hero Eyebrow
                  </label>
                  <input
                    type="text"
                    value={formData.help_hero_badge}
                    onChange={(e) =>
                      updateField("help_hero_badge", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Help Hero Headline
                  </label>
                  <input
                    type="text"
                    value={formData.help_hero_title}
                    onChange={(e) =>
                      updateField("help_hero_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Help Hero Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={formData.help_hero_subtitle}
                    onChange={(e) =>
                      updateField("help_hero_subtitle", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Typical Support Response Time Note
                  </label>
                  <input
                    type="text"
                    value={formData.help_response_time}
                    onChange={(e) =>
                      updateField("help_response_time", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Interactive FAQ Manager */}
              <div className="space-y-3 pt-3 border-t border-neutral-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-neutral-200">
                    Help Center FAQs ({helpFaqs.length})
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setHelpFaqs([...DEFAULT_HELP_FAQS]);
                        updateField(
                          "help_faqs_json",
                          JSON.stringify(DEFAULT_HELP_FAQS)
                        );
                      }}
                      className="text-xs text-neutral-300 border-neutral-700 hover:bg-neutral-800 rounded-xl gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset FAQs
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={addHelpFaq}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold gap-1 rounded-xl"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add FAQ
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {helpFaqs.map((faq, idx) => (
                    <div
                      key={faq.id || idx}
                      className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-emerald-400">
                            FAQ #{idx + 1}
                          </span>
                          <select
                            value={faq.category}
                            onChange={(e) =>
                              updateHelpFaq(idx, {
                                category: e.target.value as HelpFaqCategory,
                              })
                            }
                            className="px-2.5 py-1 bg-neutral-900 border border-neutral-700 rounded-lg text-[11px] text-white focus:outline-none focus:border-emerald-500"
                          >
                            <option value="buying">Buying &amp; Orders</option>
                            <option value="escrow">Escrow &amp; Disputes</option>
                            <option value="selling">Selling &amp; Storefronts</option>
                            <option value="safety">Safety &amp; Accounts</option>
                            <option value="ambassadors">Ambassadors</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeHelpFaq(idx)}
                          className="text-xs text-neutral-400 hover:text-rose-400 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>

                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) =>
                          updateHelpFaq(idx, { question: e.target.value })
                        }
                        placeholder="Question"
                        className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                      />
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) =>
                          updateHelpFaq(idx, { answer: e.target.value })
                        }
                        placeholder="Answer"
                        className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={faq.actionLabel || ""}
                          onChange={(e) =>
                            updateHelpFaq(idx, {
                              actionLabel: e.target.value || undefined,
                            })
                          }
                          placeholder="Optional link label (e.g. Open My Orders)"
                          className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-[11px] text-white focus:outline-none focus:border-emerald-500"
                        />
                        <input
                          type="text"
                          value={faq.actionHref || ""}
                          onChange={(e) =>
                            updateHelpFaq(idx, {
                              actionHref: e.target.value || undefined,
                            })
                          }
                          placeholder="Optional link path (e.g. /orders)"
                          className="w-full px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-[11px] text-white font-mono focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SECTION 5: FOOTER, WHATSAPP COMMUNITY & TRUST BAR         */}
        {/* ========================================================= */}
        {(activeTab === "all" || activeTab === "footer") && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                Footer, WhatsApp Community Banner &amp; Trust Pillars
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Appears globally across the footer and About page. Published custom pages from Content Pages also link automatically in the footer.
              </p>
            </div>

            {/* WHATSAPP COMMUNITY BANNER */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  WhatsApp Community Banner (&ldquo;Join the Family&rdquo;)
                </h3>
                <ToggleSwitch
                  checked={isCmsFlagEnabled(
                    formData.community_banner_enabled,
                    true
                  )}
                  onChange={(v) => updateFlag("community_banner_enabled", v)}
                  label={
                    isCmsFlagEnabled(formData.community_banner_enabled, true)
                      ? "Visible"
                      : "Hidden"
                  }
                />
              </div>

              <div
                data-preserve-dark="true"
                className="rounded-2xl border-2 border-dashed border-emerald-500/40 p-2 bg-neutral-950/80"
              >
                <div className="rounded-xl bg-gradient-to-br from-emerald-950 via-neutral-900 to-emerald-900 text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
                      {formData.community_badge}
                    </span>
                    <h4 className="text-lg font-black text-white">
                      {formData.community_title}
                    </h4>
                    <p className="text-xs text-neutral-300">
                      {formData.community_description}
                    </p>
                  </div>
                  <span className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#25D366] text-white font-bold text-xs shrink-0 self-start md:self-center">
                    {formData.community_cta_label}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={formData.community_badge}
                    onChange={(e) =>
                      updateField("community_badge", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Banner Heading
                  </label>
                  <input
                    type="text"
                    value={formData.community_title}
                    onChange={(e) =>
                      updateField("community_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Button Label
                  </label>
                  <input
                    type="text"
                    value={formData.community_cta_label}
                    onChange={(e) =>
                      updateField("community_cta_label", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Banner Description
                  </label>
                  <input
                    type="text"
                    value={formData.community_description}
                    onChange={(e) =>
                      updateField("community_description", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    WhatsApp Group / Community URL
                  </label>
                  <input
                    type="url"
                    value={formData.community_whatsapp_url}
                    onChange={(e) =>
                      updateField("community_whatsapp_url", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* FOOTER COPY & SAFETY BAR */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
              <h3 className="text-sm font-bold text-white">
                Global Footer Bio, Safety Notice &amp; Copyright
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Footer Brand Bio
                  </label>
                  <textarea
                    rows={2}
                    value={formData.footer_brand_description}
                    onChange={(e) =>
                      updateField("footer_brand_description", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Safety Disclaimer Label
                  </label>
                  <input
                    type="text"
                    value={formData.footer_safety_title}
                    onChange={(e) =>
                      updateField("footer_safety_title", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Safety Disclaimer Text
                  </label>
                  <input
                    type="text"
                    value={formData.footer_safety_text}
                    onChange={(e) =>
                      updateField("footer_safety_text", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Copyright Line
                  </label>
                  <input
                    type="text"
                    value={formData.footer_copyright_text}
                    onChange={(e) =>
                      updateField("footer_copyright_text", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Bottom Tagline (before heart)
                  </label>
                  <input
                    type="text"
                    value={formData.footer_made_with_text}
                    onChange={(e) =>
                      updateField("footer_made_with_text", e.target.value)
                    }
                    className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* TRUST BAR 4 PILLARS */}
            <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Trust &amp; Value Propositions Bar (4 Pillars)
                </h3>
                <p className="text-[11px] text-neutral-400">
                  Displayed in the Trust Bar component to build buyer and seller confidence.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {trustPillars.slice(0, 4).map((pillar, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2"
                  >
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                      Pillar #{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={pillar.title}
                      onChange={(e) =>
                        updateTrustPillar(idx, { title: e.target.value })
                      }
                      placeholder="Title"
                      className="w-full px-2.5 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                    />
                    <input
                      type="text"
                      value={pillar.desc}
                      onChange={(e) =>
                        updateTrustPillar(idx, { desc: e.target.value })
                      }
                      placeholder="Short description"
                      className="w-full px-2.5 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Bottom Floating Publish Bar */}
        <div className="sticky bottom-4 z-40 bg-neutral-900/95 backdrop-blur-md border border-neutral-800 p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {success ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
                <Check className="w-4 h-4" /> Published across the entire site!
                All pages are now updated.
              </span>
            ) : hasChanges ? (
              <span className="text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                You have unpublished CMS changes.
              </span>
            ) : (
              <span className="text-xs text-neutral-400">
                All sections synchronized with the live marketplace.
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <Link
              href="/"
              target="_blank"
              className="text-xs text-neutral-300 hover:text-white hover:underline flex items-center gap-1"
            >
              <span>View Live Site</span>
              <ArrowRight className="w-3 h-3" />
            </Link>

            <Button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-6 h-10 shadow-lg shadow-emerald-600/30 gap-1.5"
            >
              {saving ? "Publishing..." : "Publish All CMS Changes"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
