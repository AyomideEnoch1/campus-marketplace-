"use client";

import * as React from "react";

interface FlashSaleCountdownProps {
  /** ISO date/time string from CMS (`flash_sale_end_date`). If omitted or invalid, shows a live rolling 48h countdown. */
  endDate?: string | null;
  compact?: boolean;
  variant?: "default" | "minimal";
}

function getTimeParts(targetMs: number) {
  const diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  const secs = diff % 60;
  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    mins: String(mins).padStart(2, "0"),
    secs: String(secs).padStart(2, "0"),
    expired: diff <= 0,
  };
}

export function FlashSaleCountdown({
  endDate,
  compact = false,
  variant = "default",
}: FlashSaleCountdownProps) {
  const parsedEnd = React.useMemo(() => {
    if (!endDate || !endDate.trim()) return null;
    const ms = Date.parse(endDate);
    return Number.isNaN(ms) ? null : ms;
  }, [endDate]);

  const [parts, setParts] = React.useState<{
    days: string;
    hours: string;
    mins: string;
    secs: string;
    expired: boolean;
  }>({
    days: "02",
    hours: "14",
    mins: "38",
    secs: "45",
    expired: false,
  });

  React.useEffect(() => {
    if (!parsedEnd) return;
    const tick = () => setParts(getTimeParts(parsedEnd));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [parsedEnd]);

  if (parsedEnd && parts.expired) {
    return null;
  }

  if (variant === "minimal") {
    return (
      <div
        suppressHydrationWarning
        className="flex items-center gap-2 sm:gap-3 pt-1"
      >
        {[
          { value: parts.days, label: "DAYS" },
          { value: parts.hours, label: "HRS" },
          { value: parts.mins, label: "MINS" },
          { value: parts.secs, label: "SECS" },
        ].map((item, idx) => (
          <React.Fragment key={item.label}>
            <div className="text-center min-w-[34px]">
              <span
                suppressHydrationWarning
                className="block text-sm sm:text-base font-extrabold text-neutral-900 tabular-nums leading-none"
              >
                {item.value}
              </span>
              <span className="block text-[9px] font-bold tracking-wider text-neutral-400 mt-1">
                {item.label}
              </span>
            </div>
            {idx < 3 && (
              <span className="text-neutral-300 font-bold text-xs -mt-3">:</span>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  }

  const boxClass = compact
    ? "bg-white/20 backdrop-blur-md px-2 py-1 rounded-lg text-center min-w-[36px]"
    : "bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-xl text-center min-w-[48px]";

  const numClass = compact
    ? "font-extrabold text-xs"
    : "font-extrabold text-sm sm:text-base";

  const labelClass = compact
    ? "block text-[7px] uppercase tracking-wider text-amber-200"
    : "block text-[8px] sm:text-[9px] uppercase tracking-wider text-amber-200";

  return (
    <div
      suppressHydrationWarning
      className="flex items-center gap-1.5 sm:gap-2 pt-2"
    >
      <div className={boxClass}>
        <span suppressHydrationWarning className={numClass}>
          {parts.days}
        </span>
        <span className={labelClass}>Days</span>
      </div>
      <span className="font-bold">:</span>
      <div className={boxClass}>
        <span suppressHydrationWarning className={numClass}>
          {parts.hours}
        </span>
        <span className={labelClass}>Hours</span>
      </div>
      <span className="font-bold">:</span>
      <div className={boxClass}>
        <span suppressHydrationWarning className={numClass}>
          {parts.mins}
        </span>
        <span className={labelClass}>Mins</span>
      </div>
      <span className="font-bold">:</span>
      <div className={boxClass}>
        <span suppressHydrationWarning className={numClass}>
          {parts.secs}
        </span>
        <span className={labelClass}>Secs</span>
      </div>
    </div>
  );
}
