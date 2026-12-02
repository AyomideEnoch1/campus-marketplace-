"use client";

import * as React from "react";

export interface PayoutCountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  compactLabel: string;
  unlockDateLabel: string | null;
}

function computeCountdown(unlockAt: string | null | undefined, nowMs: number): PayoutCountdownState {
  if (!unlockAt) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true,
      compactLabel: "0d 00h 00m 00s",
      unlockDateLabel: null,
    };
  }

  const targetMs = new Date(unlockAt).getTime();
  if (isNaN(targetMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true,
      compactLabel: "0d 00h 00m 00s",
      unlockDateLabel: null,
    };
  }

  const diff = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  const compactLabel =
    days > 0
      ? `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
      : `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;

  let unlockDateLabel: string | null = null;
  try {
    unlockDateLabel = new Date(targetMs).toLocaleString("en-NG", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    unlockDateLabel = null;
  }

  return {
    days,
    hours,
    minutes,
    seconds,
    isExpired: diff <= 0,
    compactLabel,
    unlockDateLabel,
  };
}

export function usePayoutCountdown(
  unlockAt: string | null | undefined,
  isLocked: boolean,
  onExpire?: () => void
): PayoutCountdownState {
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const expiredFiredRef = React.useRef(false);

  React.useEffect(() => {
    expiredFiredRef.current = false;
    setNowMs(Date.now());
  }, [unlockAt, isLocked]);

  React.useEffect(() => {
    if (!isLocked || !unlockAt) return;

    const targetMs = new Date(unlockAt).getTime();
    if (isNaN(targetMs)) return;

    const interval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onExpire?.();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [unlockAt, isLocked, onExpire]);

  return React.useMemo(() => computeCountdown(unlockAt, nowMs), [unlockAt, nowMs]);
}
