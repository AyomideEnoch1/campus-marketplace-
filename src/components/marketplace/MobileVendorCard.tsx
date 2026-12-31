/*
 * From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/stupid-bullfrog-39
 * MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati)
 */
"use client";

import * as React from "react";
import Link from "next/link";
import { Globe, MapPin, Package, ShieldCheck, Store } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import styles from "./MobileVendorCard.module.css";

export interface MobileVendorCardProps {
  slug: string;
  storeName: string;
  storeDescription?: string | null;
  logo?: string | null;
  banner?: string | null;
  brandColor?: string | null;
  campusName?: string | null;
  faculty?: string | null;
  productCount: number;
  whatsappUrl?: string | null;
  websiteUrl?: string | null;
  alwaysExpanded?: boolean;
}

export function MobileVendorCard({
  slug,
  storeName,
  storeDescription,
  logo,
  banner,
  brandColor,
  campusName,
  faculty,
  productCount,
  whatsappUrl,
  websiteUrl,
  alwaysExpanded = false,
}: MobileVendorCardProps) {
  const [expanded, setExpanded] = React.useState(alwaysExpanded);
  const cardRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (alwaysExpanded) {
      setExpanded(true);
      return;
    }
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setExpanded(entry.isIntersecting);
      },
      {
        rootMargin: "0px",
        threshold: 0.05,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [alwaysExpanded]);

  const imageSrc = logo || banner || null;

  return (
    <div
      ref={cardRef}
      className={styles.card}
      data-expanded={alwaysExpanded || expanded ? "true" : "false"}
      data-static={alwaysExpanded ? "true" : "false"}
      onClick={alwaysExpanded ? undefined : () => setExpanded((prev) => !prev)}
      role={alwaysExpanded ? undefined : "button"}
      tabIndex={alwaysExpanded ? undefined : 0}
      aria-expanded={alwaysExpanded ? undefined : expanded}
      onKeyDown={
        alwaysExpanded
          ? undefined
          : (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setExpanded((prev) => !prev);
              }
            }
      }
    >
      {/* Top-right Quick Contact / Store Action */}
      {whatsappUrl ? (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.mail}
          aria-label={`Chat with ${storeName} on WhatsApp`}
          onClick={(e) => e.stopPropagation()}
        >
          <WhatsAppIcon className="w-6 h-6" />
        </a>
      ) : (
        <Link
          href={`/store/${slug}`}
          prefetch={false}
          className={styles.mail}
          aria-label={`Visit ${storeName}`}
          onClick={(e) => e.stopPropagation()}
        >
          <Store className="w-6 h-6" />
        </Link>
      )}

      {/* Profile / Store Visual */}
      <div className={styles.profilePic}>
        {imageSrc ? (
          <img src={imageSrc} alt={storeName} />
        ) : (
          <div
            className={styles.profileFallback}
            style={{
              background: `linear-gradient(135deg, ${brandColor || "#059669"} 0%, #0F172A 100%)`,
            }}
          >
            {storeName[0]?.toUpperCase() || "S"}
          </div>
        )}
      </div>

      {/* Sliding Bottom Drawer */}
      <div className={styles.bottom}>
        <div className={styles.content}>
          <div className={styles.nameRow}>
            <span className={styles.name}>{storeName}</span>
            <ShieldCheck className={styles.verifiedIcon} />
          </div>

          {(campusName || faculty) && (
            <span className={styles.campusLine}>
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {campusName}
                {faculty ? ` • ${faculty}` : ""}
              </span>
            </span>
          )}

          <span className={styles.aboutMe}>
            {storeDescription || "Verified campus student storefront."}
          </span>
        </div>

        <div className={styles.bottomBottom}>
          <div className={styles.socialLinksContainer}>
            <span className={styles.productCount}>
              <Package className="w-3.5 h-3.5 shrink-0" />
              {productCount}
            </span>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label={`WhatsApp ${storeName}`}
                onClick={(e) => e.stopPropagation()}
              >
                <WhatsAppIcon />
              </a>
            )}

            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialLink}
                aria-label={`Visit ${storeName} website`}
                onClick={(e) => e.stopPropagation()}
              >
                <Globe />
              </a>
            )}
          </div>

          <Link
            href={`/store/${slug}`}
            prefetch={false}
            className={styles.button}
            onClick={(e) => e.stopPropagation()}
          >
            Visit Store
          </Link>
        </div>
      </div>
    </div>
  );
}
