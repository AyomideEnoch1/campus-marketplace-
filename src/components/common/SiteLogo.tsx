"use client";

import * as React from "react";
import { DEFAULT_SITE_LOGO_URL, resolveSiteLogoUrl } from "@/lib/branding";
import { useSiteLogo } from "@/lib/branding-context";

export interface SiteLogoProps {
  /** Optional explicit override URL (e.g., live CMS preview before saving) */
  src?: string | null;
  /** Visual size preset */
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  /** Show the "Shop • Sell • Connect" tagline beside or below on larger screens */
  showTagline?: boolean;
  /** Wrap in a crisp light pill when placed on dark surfaces so dark wordmarks stay legible */
  onDark?: boolean;
  className?: string;
  imgClassName?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<NonNullable<SiteLogoProps["size"]>, string> = {
  xs: "h-8 sm:h-9 w-auto max-w-[115px] sm:max-w-[130px]",
  sm: "h-10 sm:h-11 w-auto max-w-[140px] sm:max-w-[165px]",
  md: "h-11 sm:h-12 md:h-[54px] w-auto max-w-[145px] sm:max-w-[175px] md:max-w-[195px]",
  lg: "h-14 sm:h-16 md:h-[72px] w-auto max-w-[200px] sm:max-w-[235px] md:max-w-[260px]",
  xl: "h-20 sm:h-24 w-auto max-w-[260px] sm:max-w-[300px]",
};

export function SiteLogo({
  src,
  size = "md",
  showTagline = false,
  onDark = false,
  className = "",
  imgClassName = "",
  alt = "ọjà",
}: SiteLogoProps) {
  const contextLogo = useSiteLogo();
  const desiredSrc = src ? resolveSiteLogoUrl(src) : contextLogo;
  const [imgSrc, setImgSrc] = React.useState(desiredSrc);

  React.useEffect(() => {
    setImgSrc(desiredSrc);
  }, [desiredSrc]);

  const imageEl = (
    <img
      src={imgSrc}
      alt={alt}
      onError={() => {
        if (imgSrc !== DEFAULT_SITE_LOGO_URL) {
          setImgSrc(DEFAULT_SITE_LOGO_URL);
        }
      }}
      className={`${SIZE_CLASSES[size]} shrink-0 object-contain object-left select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-transform duration-200 ${imgClassName}`}
    />
  );

  if (onDark) {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 rounded-xl bg-white px-2.5 py-1.5 shadow-md ring-1 ring-white/20 ${className}`}
      >
        {imageEl}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 gap-2.5 ${className}`}>
      {imageEl}
      {showTagline && (
        <span className="text-[11px] font-semibold text-neutral-500 tracking-tight hidden xl:inline-block border-l border-neutral-200 pl-2.5 leading-tight whitespace-nowrap">
          Shop &bull; Sell &bull; Connect
        </span>
      )}
    </span>
  );
}
