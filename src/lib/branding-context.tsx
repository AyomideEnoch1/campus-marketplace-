"use client";

import * as React from "react";
import { DEFAULT_SITE_LOGO_URL, resolveSiteLogoUrl } from "./branding";
import {
  DEFAULT_SITE_CMS,
  type FooterCustomPageLink,
  type SiteCmsConfig,
} from "./cms";

interface SiteBrandingContextValue {
  logoUrl: string;
  cms: SiteCmsConfig;
  customPages: FooterCustomPageLink[];
}

const SiteBrandingContext = React.createContext<SiteBrandingContextValue>({
  logoUrl: DEFAULT_SITE_LOGO_URL,
  cms: DEFAULT_SITE_CMS,
  customPages: [],
});

export function SiteBrandingProvider({
  logoUrl,
  cms,
  customPages = [],
  children,
}: {
  logoUrl?: string | null;
  cms?: SiteCmsConfig;
  customPages?: FooterCustomPageLink[];
  children: React.ReactNode;
}) {
  const value = React.useMemo<SiteBrandingContextValue>(() => {
    const resolvedCms = cms ?? DEFAULT_SITE_CMS;
    return {
      logoUrl: resolveSiteLogoUrl(logoUrl ?? resolvedCms.site_logo_url),
      cms: resolvedCms,
      customPages,
    };
  }, [logoUrl, cms, customPages]);

  return (
    <SiteBrandingContext.Provider value={value}>
      {children}
    </SiteBrandingContext.Provider>
  );
}

export function useSiteLogo(): string {
  return React.useContext(SiteBrandingContext).logoUrl;
}

export function useSiteCms(): SiteCmsConfig {
  return React.useContext(SiteBrandingContext).cms;
}

export function useCustomCmsPages(): FooterCustomPageLink[] {
  return React.useContext(SiteBrandingContext).customPages;
}
