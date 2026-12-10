/**
 * Canonical Escrow Inspection & Dispute Window Rules
 *
 * Single source of truth shared by both API routes and UI pages:
 * - Standard buyer inspection & dispute window: 24 hours from verified handover (`delivered_at`).
 * - Before handover (`paid_held`): buyer may only open a `VENDOR_NO_SHOW` dispute.
 * - After verified handover (`delivered` / `confirmed`): buyer may open any valid dispute reason
 *   strictly BEFORE `dispute_deadline` (or `delivered_at + 24h` if not explicitly set).
 * - Once expired (or once funds are `payout_pending`, `released`, `refunded`, `split`, or unpaid),
 *   buyer disputes are closed (admins may still override via admin mediation if needed).
 */

export const INSPECTION_WINDOW_HOURS = 24;
export const INSPECTION_WINDOW_MS = INSPECTION_WINDOW_HOURS * 60 * 60 * 1000;

export const ALLOWED_DISPUTE_REASONS = [
  "ITEM_NOT_AS_DESCRIBED",
  "DEFECTIVE_OR_DAMAGED",
  "VENDOR_NO_SHOW",
  "WRONG_ITEM_DELIVERED",
  "OTHER",
] as const;

export type DisputeReason = (typeof ALLOWED_DISPUTE_REASONS)[number];

export const DISPUTE_REASON_LABELS: Record<DisputeReason, string> = {
  ITEM_NOT_AS_DESCRIBED: "Item condition not as described",
  DEFECTIVE_OR_DAMAGED: "Item is damaged or defective",
  VENDOR_NO_SHOW: "Vendor failed to meet at agreed meetup point",
  WRONG_ITEM_DELIVERED: "Completely different product delivered",
  OTHER: "Other issue",
};

export function isValidDisputeReason(reason: unknown): reason is DisputeReason {
  return (
    typeof reason === "string" &&
    (ALLOWED_DISPUTE_REASONS as readonly string[]).includes(reason)
  );
}

export interface DisputeWindowOrderInput {
  escrow_mode?: string | null;
  escrow_status?: string | null;
  status?: string | null;
  delivered_at?: Date | string | null;
  dispute_deadline?: Date | string | null;
  dispute?: { id?: string; status?: string } | null;
}

export interface DisputeWindowState {
  canOpenDispute: boolean;
  allowedReasons: DisputeReason[];
  deadline: Date | null;
  isExpired: boolean;
  remainingMs: number;
  blockedReason: string | null;
}

/**
 * Returns the effective dispute deadline Date for a handed-over order.
 */
export function getEffectiveDisputeDeadline(
  order: Pick<DisputeWindowOrderInput, "delivered_at" | "dispute_deadline">
): Date | null {
  if (order.dispute_deadline) {
    const d = new Date(order.dispute_deadline);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (order.delivered_at) {
    const delivered = new Date(order.delivered_at);
    if (!Number.isNaN(delivered.getTime())) {
      return new Date(delivered.getTime() + INSPECTION_WINDOW_MS);
    }
  }
  return null;
}

/**
 * Evaluates whether a buyer can currently open a dispute on an order and which reasons are permitted.
 */
export function evaluateDisputeWindow(
  order: DisputeWindowOrderInput,
  now: Date = new Date()
): DisputeWindowState {
  const deadline = getEffectiveDisputeDeadline(order);
  const nowMs = now.getTime();
  const isExpired = deadline ? nowMs > deadline.getTime() : false;
  const remainingMs = deadline ? Math.max(0, deadline.getTime() - nowMs) : 0;

  if (order.escrow_mode && order.escrow_mode !== "escrow") {
    return {
      canOpenDispute: false,
      allowedReasons: [],
      deadline,
      isExpired,
      remainingMs,
      blockedReason: "Escrow disputes are only available on escrow-protected orders.",
    };
  }

  if (order.dispute || order.escrow_status === "disputed") {
    return {
      canOpenDispute: false,
      allowedReasons: [],
      deadline,
      isExpired,
      remainingMs,
      blockedReason: "A dispute is already active or recorded for this order.",
    };
  }

  const escrowStatus = order.escrow_status || "pending";

  if (
    escrowStatus === "released" ||
    escrowStatus === "refunded" ||
    escrowStatus === "split" ||
    escrowStatus === "payout_pending"
  ) {
    return {
      canOpenDispute: false,
      allowedReasons: [],
      deadline,
      isExpired,
      remainingMs,
      blockedReason: `Cannot open dispute: escrow funds are already in '${escrowStatus}' state.`,
    };
  }

  if (escrowStatus === "pending" || order.status === "CANCELLED") {
    return {
      canOpenDispute: false,
      allowedReasons: [],
      deadline,
      isExpired,
      remainingMs,
      blockedReason: "Payment must be confirmed in escrow before a dispute can be opened.",
    };
  }

  // Paid & held in escrow, before physical handover: only VENDOR_NO_SHOW is valid
  if (escrowStatus === "paid_held") {
    return {
      canOpenDispute: true,
      allowedReasons: ["VENDOR_NO_SHOW"],
      deadline: null,
      isExpired: false,
      remainingMs: 0,
      blockedReason: null,
    };
  }

  // Handed over (`delivered` or `confirmed`): must have delivered_at and be within 24h window
  if (escrowStatus === "delivered" || escrowStatus === "confirmed") {
    if (!order.delivered_at || !deadline) {
      return {
        canOpenDispute: false,
        allowedReasons: [],
        deadline: null,
        isExpired: false,
        remainingMs: 0,
        blockedReason: "Cannot dispute an order without a verified handover timestamp.",
      };
    }

    if (isExpired) {
      return {
        canOpenDispute: false,
        allowedReasons: [],
        deadline,
        isExpired: true,
        remainingMs: 0,
        blockedReason: `The ${INSPECTION_WINDOW_HOURS}-hour inspection and dispute window following item handover has expired.`,
      };
    }

    return {
      canOpenDispute: true,
      allowedReasons: [...ALLOWED_DISPUTE_REASONS],
      deadline,
      isExpired: false,
      remainingMs,
      blockedReason: null,
    };
  }

  return {
    canOpenDispute: false,
    allowedReasons: [],
    deadline,
    isExpired,
    remainingMs,
    blockedReason: `Cannot open dispute for order in '${escrowStatus}' status.`,
  };
}
