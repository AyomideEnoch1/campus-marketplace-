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
  xs: "h-7 w-auto",
  sm: "h-9 w-auto",
  md: "h-10 sm:h-11 w-auto",
  lg: "h-12 sm:h-14 w-auto",
  xl: "h-16 sm:h-20 w-auto",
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
      className={`${SIZE_CLASSES[size]} object-contain select-none transition-transform duration-200 ${imgClassName}`}
    />
  );

  if (onDark) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-white/95 px-2 py-1 shadow-sm ${className}`}
      >
        {imageEl}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {imageEl}
      {showTagline && (
        <span className="text-[10px] font-semibold text-neutral-400 tracking-tight hidden xl:inline-block border-l border-neutral-200 pl-2 leading-tight">
          Shop &bull; Sell &bull; Connect
        </span>
      )}
    </span>
  );
}
