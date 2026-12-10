"use client";

import * as React from "react";
import { DEFAULT_SITE_LOGO_URL, resolveSiteLogoUrl } from "./branding";

interface SiteBrandingContextValue {
  logoUrl: string;
}

const SiteBrandingContext = React.createContext<SiteBrandingContextValue>({
  logoUrl: DEFAULT_SITE_LOGO_URL,
});

export function SiteBrandingProvider({
  logoUrl,
  children,
}: {
  logoUrl?: string | null;
  children: React.ReactNode;
}) {
  const value = React.useMemo(
    () => ({ logoUrl: resolveSiteLogoUrl(logoUrl) }),
    [logoUrl]
  );

  return (
    <SiteBrandingContext.Provider value={value}>
      {children}
    </SiteBrandingContext.Provider>
  );
}

export function useSiteLogo(): string {
  return React.useContext(SiteBrandingContext).logoUrl;
}
