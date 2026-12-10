"use client";

import * as React from "react";

export interface PlatformSettingsState {
  enableStandardVendorAccess: boolean;
  enableFoundingVendorCoupon: boolean;
  enableFlutterwaveCheckout: boolean;
  isFlutterwaveLocked: boolean;
  requireVendorPayment: boolean;
  vendorAccessFee: number;
  vendorAccessDurationDays: number;
  loading: boolean;
  refetch: () => Promise<void>;
}

interface CachedPlatformSettings {
  enableStandardVendorAccess: boolean;
  enableFoundingVendorCoupon: boolean;
  enableFlutterwaveCheckout: boolean;
  isFlutterwaveLocked: boolean;
  requireVendorPayment: boolean;
  vendorAccessFee: number;
  vendorAccessDurationDays: number;
}

let cachedSettings: CachedPlatformSettings | null = null;
let cachedAt = 0;
let inFlightPromise: Promise<CachedPlatformSettings | null> | null = null;
const SETTINGS_TTL_MS = 60 * 1000;

async function loadPlatformSettings(force = false): Promise<CachedPlatformSettings | null> {
  if (!force && cachedSettings && Date.now() - cachedAt < SETTINGS_TTL_MS) {
    return cachedSettings;
  }
  if (!force && inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = fetch("/api/platform-settings")
    .then(async (res) => {
      if (!res.ok) return null;
      const data = await res.json();
      const parsed: CachedPlatformSettings = {
        enableStandardVendorAccess: data.enableStandardVendorAccess !== false,
        enableFoundingVendorCoupon: data.enableFoundingVendorCoupon !== false,
        enableFlutterwaveCheckout: Boolean(data.enableFlutterwaveCheckout),
        isFlutterwaveLocked: Boolean(data.isFlutterwaveLocked),
        requireVendorPayment: data.requireVendorPayment !== false,
        vendorAccessFee: Number(data.vendorAccessFee) || 15000,
        vendorAccessDurationDays: Number(data.vendorAccessDurationDays) || 365,
      };
      cachedSettings = parsed;
      cachedAt = Date.now();
      return parsed;
    })
    .catch(() => null)
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}

export function usePlatformSettings(): PlatformSettingsState {
  const initialLocked = process.env.NEXT_PUBLIC_FLUTTERWAVE_LOCKED !== "false";

  const [settings, setSettings] = React.useState({
    enableStandardVendorAccess: cachedSettings?.enableStandardVendorAccess ?? true,
    enableFoundingVendorCoupon: cachedSettings?.enableFoundingVendorCoupon ?? true,
    enableFlutterwaveCheckout: cachedSettings?.enableFlutterwaveCheckout ?? !initialLocked,
    isFlutterwaveLocked: cachedSettings?.isFlutterwaveLocked ?? initialLocked,
    requireVendorPayment: cachedSettings?.requireVendorPayment ?? true,
    vendorAccessFee: cachedSettings?.vendorAccessFee ?? 15000,
    vendorAccessDurationDays: cachedSettings?.vendorAccessDurationDays ?? 365,
    loading: !cachedSettings,
  });

  const fetchSettings = React.useCallback(async (force = false) => {
    const data = await loadPlatformSettings(force);
    if (data) {
      setSettings({ ...data, loading: false });
    } else {
      setSettings((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  React.useEffect(() => {
    fetchSettings(false);
  }, [fetchSettings]);

  const refetch = React.useCallback(async () => {
    await fetchSettings(true);
  }, [fetchSettings]);

  return {
    ...settings,
    refetch,
  };
}
