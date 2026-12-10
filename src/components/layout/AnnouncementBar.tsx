import Link from "next/link";
import { Sparkles, Truck, ShieldCheck } from "lucide-react";
import { getCachedSiteCms } from "@/lib/db/queries";
import { isCmsFlagEnabled } from "@/lib/cms";
import { AnnouncementBarWrapper } from "./AnnouncementBarWrapper";

export async function AnnouncementBar() {
  const cms = await getCachedSiteCms();

  if (!isCmsFlagEnabled(cms.announcement_enabled, true)) {
    return null;
  }

  return (
    <AnnouncementBarWrapper>
      <div className="hidden md:block bg-neutral-900 text-white text-xs py-2 px-4 transition-colors border-b border-neutral-800">
        <div className="container mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 text-neutral-300 min-w-0">
            {cms.announcement_left_text && (
              <span className="flex items-center gap-1.5 shrink-0">
                <Truck className="w-3.5 h-3.5 text-neutral-400" />
                <span>{cms.announcement_left_text}</span>
              </span>
            )}
            <span className="flex items-center gap-1.5 text-amber-300 font-medium truncate">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{cms.announcement_bar}</span>
            </span>
            {cms.announcement_right_text && (
              <span className="hidden lg:flex items-center gap-1.5 shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-neutral-400" />
                <span>{cms.announcement_right_text}</span>
              </span>
            )}
          </div>

          {cms.announcement_cta_label && (
            <div className="flex items-center gap-4 text-neutral-300 shrink-0">
              <Link
                href={cms.announcement_cta_href || "/auth/register?role=vendor"}
                className="hover:text-white transition-colors text-white font-semibold"
              >
                {cms.announcement_cta_label} &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>
    </AnnouncementBarWrapper>
  );
}
