"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  ArrowRight,
  CheckCircle2,
  X,
  AlertCircle,
  Loader2,
  Store,
  UserCheck,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SingleImageUpload } from "@/components/ui/single-image-upload";
import { formatNigerianPhone } from "@/lib/utils";
import { toast } from "sonner";

const BUSINESS_CATEGORIES = [
  "Fashion & Apparel",
  "Electronics & Gadgets",
  "Books & Academic Supplies",
  "Hostel & Home Essentials",
  "Beauty & Personal Care",
  "Food & Groceries",
  "Services & Tutoring",
  "Sports & Fitness",
  "Other",
];

interface CampusOption {
  id: string;
  name: string;
  city?: string | null;
}

export interface UpgradeToNonStudentCardProps {
  /** Whether the user is currently a student or already non-student */
  accountType: "student" | "non-student";
  /** True if the user already owns a VendorProfile */
  hasVendorProfile: boolean;
  /** Existing vendor info (if vendor) */
  vendorInfo?: {
    storeName?: string | null;
    sellerType?: string | null;
    businessName?: string | null;
    businessCategory?: string | null;
    businessAddress?: string | null;
    isRegisteredBusiness?: boolean | null;
    whatsapp?: string | null;
    campusId?: string | null;
  } | null;
  /** Available campuses (used when a Student Buyer upgrades directly to a Non-Student Vendor Store) */
  availableCampuses?: CampusOption[];
  /** User's existing phone number for prefilling WhatsApp */
  userPhone?: string | null;
  /** Optional callback after successful upgrade */
  onUpgraded?: () => void;
}

export function UpgradeToNonStudentCard({
  accountType,
  hasVendorProfile,
  vendorInfo,
  availableCampuses = [],
  userPhone,
  onUpgraded,
}: UpgradeToNonStudentCardProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);
  const [upgradedLocal, setUpgradedLocal] = React.useState(
    accountType === "non-student" || vendorInfo?.sellerType === "guest"
  );

  // For Student Buyers: choose between "buyer" (Non-Student Buyer) or "vendor" (Non-Student Vendor Store)
  const [targetMode, setTargetMode] = React.useState<"buyer" | "vendor">(
    hasVendorProfile ? "vendor" : "buyer"
  );

  // Business & Store form fields
  const [storeName, setStoreName] = React.useState(vendorInfo?.storeName || "");
  const [businessName, setBusinessName] = React.useState(
    vendorInfo?.businessName || vendorInfo?.storeName || ""
  );
  const [businessCategory, setBusinessCategory] = React.useState(
    vendorInfo?.businessCategory || "Fashion & Apparel"
  );
  const [businessAddress, setBusinessAddress] = React.useState(
    vendorInfo?.businessAddress || ""
  );
  const [campusId, setCampusId] = React.useState(
    vendorInfo?.campusId || availableCampuses[0]?.id || ""
  );
  const [whatsapp, setWhatsapp] = React.useState(
    vendorInfo?.whatsapp || userPhone || "+234 "
  );
  const [isRegisteredBusiness, setIsRegisteredBusiness] = React.useState(
    Boolean(vendorInfo?.isRegisteredBusiness)
  );
  const [cacNumber, setCacNumber] = React.useState("");
  const [cacDocumentPath, setCacDocumentPath] = React.useState("");
  const [governmentIdType, setGovernmentIdType] = React.useState<string>("");
  const [idDocumentPath, setIdDocumentPath] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const payload: Record<string, any> = {
        targetMode: hasVendorProfile ? "vendor" : targetMode,
      };

      if (hasVendorProfile || targetMode === "vendor") {
        payload.businessName = businessName.trim();
        payload.businessCategory = businessCategory;
        payload.businessAddress = businessAddress.trim();
        payload.isRegisteredBusiness = isRegisteredBusiness;
        if (isRegisteredBusiness && cacNumber.trim()) {
          payload.cacNumber = cacNumber.trim();
        }
        if (isRegisteredBusiness && cacDocumentPath) {
          payload.cacDocumentPath = cacDocumentPath;
        }
        if (governmentIdType) {
          payload.governmentIdType = governmentIdType;
        }
        if (idDocumentPath) {
          payload.idDocumentPath = idDocumentPath;
        }
        if (!hasVendorProfile) {
          payload.storeName = (storeName.trim() || businessName.trim());
          payload.campusId = campusId;
          payload.whatsapp = whatsapp;
        }
      }

      const res = await fetch("/api/account/upgrade-to-non-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upgrade account.");
      }

      toast.success(data.message || "Account upgraded to Non-Student!");
      setUpgradedLocal(true);
      setIsOpen(false);
      if (onUpgraded) onUpgraded();

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Already upgraded state
  if (upgradedLocal) {
    return (
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 text-blue-700">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold text-sm text-neutral-950">
                {hasVendorProfile
                  ? "Non-Student Vendor Account"
                  : "Non-Student Account"}
              </h3>
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3 mr-1" /> Active
              </Badge>
            </div>
            <p className="text-xs text-neutral-500">
              {hasVendorProfile && (vendorInfo?.businessName || businessName)
                ? `${vendorInfo?.businessName || businessName}${
                    vendorInfo?.businessCategory || businessCategory
                      ? ` · ${vendorInfo?.businessCategory || businessCategory}`
                      : ""
                  }`
                : "Your account is configured as a Non-Student account on Ọjà."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Upgrade Banner Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold text-sm text-neutral-950">
                Upgrade to Non-Student Account
              </h3>
              <Badge
                variant="secondary"
                className="text-[10px] font-bold uppercase tracking-wider"
              >
                Current: {hasVendorProfile ? "Student Vendor" : "Student Account"}
              </Badge>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">
              {hasVendorProfile
                ? "Graduated or operating as a local/off-campus business? Upgrade your storefront to a Non-Student Vendor account without losing your products, reviews, or orders."
                : "Graduated or shopping/selling as a non-student? Switch to a Non-Student Buyer account or upgrade directly into a Non-Student Vendor storefront."}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setError(null);
            setIsOpen(true);
          }}
          className="bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs shrink-0 gap-1.5 rounded-xl px-4 h-10"
        >
          <span>Upgrade Account</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Upgrade Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => !submitting && setIsOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-neutral-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-neutral-950">
                  Upgrade to Non-Student Account
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  All existing orders, reviews, wishlist, and history stay intact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setIsOpen(false)}
                className="p-2 rounded-xl text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {/* Buyer Mode Selector (only for Student Buyers without a vendor profile) */}
              {!hasVendorProfile && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-800 block">
                    Choose your Non-Student account type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setTargetMode("buyer")}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        targetMode === "buyer"
                          ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600"
                          : "border-neutral-200 hover:border-neutral-300 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <UserCheck
                          className={`w-4 h-4 ${
                            targetMode === "buyer"
                              ? "text-emerald-700"
                              : "text-neutral-500"
                          }`}
                        />
                        {targetMode === "buyer" && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <p className="text-xs font-extrabold text-neutral-950">
                        Non-Student Buyer
                      </p>
                      <p className="text-[11px] text-neutral-500 leading-snug">
                        Instant upgrade. Shop across all campuses without student prompts.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetMode("vendor")}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        targetMode === "vendor"
                          ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600"
                          : "border-neutral-200 hover:border-neutral-300 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Store
                          className={`w-4 h-4 ${
                            targetMode === "vendor"
                              ? "text-emerald-700"
                              : "text-neutral-500"
                          }`}
                        />
                        {targetMode === "vendor" && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <p className="text-xs font-extrabold text-neutral-950">
                        Non-Student Vendor Store
                      </p>
                      <p className="text-[11px] text-neutral-500 leading-snug">
                        Open a local/off-campus merchant storefront and sell to students.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* Business Details (shown for Student Vendors or Buyers upgrading to Non-Student Vendor) */}
              {(hasVendorProfile || targetMode === "vendor") && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 text-xs text-neutral-700 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Provide your business details to switch to a{" "}
                      <strong>Non-Student Vendor</strong> profile.
                    </span>
                  </div>

                  {!hasVendorProfile && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-xs font-bold text-neutral-800 block mb-1">
                          Storefront Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={50}
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          placeholder="e.g. Prime Tech Lagos"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs sm:text-sm text-neutral-950 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-neutral-800 block mb-1">
                          Primary Campus to Serve *
                        </label>
                        <select
                          required
                          value={campusId}
                          onChange={(e) => setCampusId(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs sm:text-sm text-neutral-950 bg-white focus:outline-none focus:border-emerald-600"
                        >
                          <option value="" disabled>
                            Select campus...
                          </option>
                          {availableCampuses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} {c.city ? `(${c.city})` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-neutral-800 block mb-1">
                          Store WhatsApp Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={whatsapp}
                          onChange={(e) =>
                            setWhatsapp(formatNigerianPhone(e.target.value))
                          }
                          placeholder="+234 801 234 5678"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs sm:text-sm text-neutral-950 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Business / Brand Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="e.g. Prime Tech Ventures"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs sm:text-sm text-neutral-950 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Business Category *
                      </label>
                      <select
                        required
                        value={businessCategory}
                        onChange={(e) => setBusinessCategory(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs sm:text-sm text-neutral-950 bg-white focus:outline-none focus:border-emerald-600"
                      >
                        {BUSINESS_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-800 block mb-1">
                      Business / Operating Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={businessAddress}
                      onChange={(e) => setBusinessAddress(e.target.value)}
                      placeholder="e.g. 14 University Road, Akoka, Yaba, Lagos"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs sm:text-sm text-neutral-950 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  {/* Optional Registered Business (CAC) */}
                  <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRegisteredBusiness}
                        onChange={(e) =>
                          setIsRegisteredBusiness(e.target.checked)
                        }
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-neutral-300"
                      />
                      <span className="text-xs font-bold text-neutral-900">
                        My business is registered with CAC (Optional)
                      </span>
                    </label>

                    {isRegisteredBusiness && (
                      <div className="space-y-3 pt-1">
                        <div>
                          <label className="text-[11px] font-semibold text-neutral-700 block mb-1">
                            CAC Registration Number (RC / BN)
                          </label>
                          <input
                            type="text"
                            value={cacNumber}
                            onChange={(e) => setCacNumber(e.target.value)}
                            placeholder="e.g. BN 3456789"
                            className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white text-xs text-neutral-950 focus:outline-none focus:border-emerald-600"
                          />
                        </div>
                        <SingleImageUpload
                          value={cacDocumentPath}
                          onChange={(url) => setCacDocumentPath(url)}
                          label="Upload CAC Certificate (Optional)"
                        />
                      </div>
                    )}
                  </div>

                  {/* Optional Government ID */}
                  <div className="space-y-2.5">
                    <label className="text-xs font-bold text-neutral-800 block">
                      Government ID Verification (Optional — boosts buyer trust)
                    </label>
                    <select
                      value={governmentIdType}
                      onChange={(e) => setGovernmentIdType(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs text-neutral-950 bg-white focus:outline-none focus:border-emerald-600"
                    >
                      <option value="">Skip for now</option>
                      <option value="nin">National ID (NIN Slip / Card)</option>
                      <option value="voters_card">Voter&apos;s Card</option>
                      <option value="drivers_license">Driver&apos;s License</option>
                      <option value="international_passport">
                        International Passport
                      </option>
                    </select>

                    {governmentIdType && (
                      <SingleImageUpload
                        value={idDocumentPath}
                        onChange={(url) => setIdDocumentPath(url)}
                        label="Upload Government ID Photo"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-3 border-t border-neutral-100 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() => setIsOpen(false)}
                  className="rounded-xl text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold px-5 gap-1.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Upgrading...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {!hasVendorProfile && targetMode === "buyer"
                          ? "Confirm Non-Student Buyer Upgrade"
                          : "Confirm Non-Student Vendor Upgrade"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
