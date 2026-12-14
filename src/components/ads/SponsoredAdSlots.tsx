"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Store } from "lucide-react";
import type { AdCampaignRecord } from "@/lib/ads-types";

const CLIENT_BOT_RE =
  /bot|crawler|spider|headless|slurp|meta-externalagent|gptbot|bytespider|claudebot|reflectionbot|elevenlabscrawler|mj12bot|seranking/i;

function sendAdEvent(campaignId: string, eventType: "IMPRESSION" | "CLICK") {
  if (typeof navigator !== "undefined") {
    if (navigator.webdriver || CLIENT_BOT_RE.test(navigator.userAgent || "")) {
      return;
    }
  }

  const payload = JSON.stringify({ campaignId, eventType });
  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/ads/event", blob)) return;
    }
    fetch("/api/ads/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

function AdCardTrackable({
  ad,
  children,
}: {
  ad: AdCampaignRecord;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const storageKey = `oja_ad_imp_${ad.id}`;
    try {
      if (sessionStorage.getItem(storageKey) === "1") return;
    } catch {}

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          try {
            sessionStorage.setItem(storageKey, "1");
          } catch {}
          sendAdEvent(ad.id, "IMPRESSION");
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ad.id]);

  return (
    <div ref={ref} onClick={() => sendAdEvent(ad.id, "CLICK")}>
      {children}
    </div>
  );
}

export function SponsoredAdSlots({ ads }: { ads: AdCampaignRecord[] }) {
  if (!ads || ads.length === 0) return null;

  const banners = ads.filter((a) => a.placement === "BANNER_HERO");
  const cards = ads.filter((a) => a.placement !== "BANNER_HERO");

  return (
    <div className="space-y-4">
      {/* Sponsored Banner Slots */}
      {banners.map((ad) => {
        const isExternal = /^https?:\/\//i.test(ad.targetUrl);
        const content = (
          <div className="rounded-2xl border border-neutral-200 bg-[#0D1F18] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-600 transition-colors">
            <div className="flex items-center gap-4 min-w-0">
              {ad.imageUrl && (
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-white/10 shrink-0"
                />
              )}
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Sponsored
                  </span>
                  {ad.vendorName && (
                    <span className="text-[11px] text-neutral-300 truncate">
                      {ad.vendorName}
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                  {ad.title}
                </h3>
                {ad.subtitle && (
                  <p className="text-xs text-neutral-300 line-clamp-1">
                    {ad.subtitle}
                  </p>
                )}
              </div>
            </div>

            <span className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 self-start sm:self-center">
              <span>Explore</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        );

        return (
          <AdCardTrackable key={ad.id} ad={ad}>
            {isExternal ? (
              <a
                href={ad.targetUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="block"
              >
                {content}
              </a>
            ) : (
              <Link href={ad.targetUrl} prefetch={false} className="block">
                {content}
              </Link>
            )}
          </AdCardTrackable>
        );
      })}

      {/* Sponsored Products & Featured Store Spotlights */}
      {cards.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Sponsored Campus Spotlights
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cards.map((ad) => (
              <AdCardTrackable key={ad.id} ad={ad}>
                <Link
                  href={ad.targetUrl}
                  prefetch={false}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-neutral-200 hover:border-emerald-500 transition-colors"
                >
                  {ad.imageUrl ? (
                    <img
                      src={ad.imageUrl}
                      alt={ad.title}
                      className="w-12 h-12 rounded-xl object-cover border border-neutral-100 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600">
                        {ad.placement === "FEATURED_STORE"
                          ? "Featured Store"
                          : "Sponsored"}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-neutral-950 truncate mt-1">
                      {ad.title}
                    </p>
                    {ad.subtitle && (
                      <p className="text-[11px] text-neutral-500 truncate">
                        {ad.subtitle}
                      </p>
                    )}
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </Link>
              </AdCardTrackable>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
