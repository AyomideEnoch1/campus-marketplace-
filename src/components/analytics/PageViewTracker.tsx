"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const CLIENT_BOT_RE =
  /bot|crawler|spider|headless|slurp|mediapartners|meta-externalagent|gptbot|bytespider|claudebot|reflectionbot|elevenlabscrawler|mj12bot|seranking|lighthouse|pagespeed|pingdom|uptime/i;

export function PageViewTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/admin")) return;
    if (typeof navigator !== "undefined") {
      if (navigator.webdriver || CLIENT_BOT_RE.test(navigator.userAgent || "")) {
        return;
      }
    }
    if (lastTrackedRef.current === pathname) return;
    lastTrackedRef.current = pathname;

    const payload = JSON.stringify({ path: pathname });

    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        const sent = navigator.sendBeacon("/api/analytics/track", blob);
        if (sent) return;
      }

      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore analytics errors
    }
  }, [pathname]);

  return null;
}
