/**
 * End-to-End Dispute Window Integration Test Suite
 *
 * Loads and executes the ACTUAL Next.js route handlers & lib modules
 * (`verify-delivery-code`, `disputes/open`, `disputes/[id]/respond`,
 * `disputes/resolve`, `escrow/release-funds`, `escrow/cron-auto-release`,
 * `orders/[orderId]`, `lib/escrow`, `lib/dispute-window`) against a stateful
 * in-memory Prisma double with full constraint/transaction fidelity.
 *
 * Zero production DB mutations, zero external emails sent.
 */

const fs = require("fs");
const path = require("path");
const ts = require("typescript");
const crypto = require("crypto");

process.env.MOCK_FLUTTERWAVE = "true";
process.env.CRON_SECRET = "test_cron_secret_dispute_window_2026";
process.env.NODE_ENV = "test";

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");

// Stateful in-memory DB + session context
const db = {
  orders: new Map(),
  disputes: new Map(),
  deliveryCodes: new Map(),
  payouts: new Map(),
  refunds: new Map(),
  escrowLedger: [],
  notifications: [],
  emails: [],
  activityLogs: [],
};

let currentSession = null;

function resetDb() {
  db.orders.clear();
  db.disputes.clear();
  db.deliveryCodes.clear();
  db.payouts.clear();
  db.refunds.clear();
  db.escrowLedger.length = 0;
  db.notifications.length = 0;
  db.emails.length = 0;
  db.activityLogs.length = 0;
  currentSession = null;
}

function hydrateOrder(order) {
  if (!order) return null;
  const dispute = Array.from(db.disputes.values()).find((d) => d.orderId === order.id) || null;
  const deliveryCode = db.deliveryCodes.get(order.id) || null;
  const payouts = Array.from(db.payouts.values()).filter((p) => p.orderId === order.id);
  return {
    ...order,
    dispute,
    deliveryCode,
    payouts,
    payments: order.payments || [],
    items: order.items || [],
  };
}

function matchOrderWhere(order, where) {
  if (!where) return true;
  if (where.OR) {
    return where.OR.some((clause) => matchOrderWhere(order, clause));
  }
  if (where.id !== undefined && order.id !== where.id) return false;
  if (where.orderNumber !== undefined && order.orderNumber !== where.orderNumber) return false;
  if (where.tx_ref !== undefined && order.tx_ref !== where.tx_ref) return false;
  if (where.escrow_mode !== undefined && order.escrow_mode !== where.escrow_mode) return false;
  if (where.escrow_status !== undefined) {
    if (typeof where.escrow_status === "string" && order.escrow_status !== where.escrow_status) return false;
    if (where.escrow_status?.in && !where.escrow_status.in.includes(order.escrow_status)) return false;
  }
  if (where.delivered_at?.not === null && !order.delivered_at) return false;
  return true;
}

const mockPrisma = {
  order: {
    async findUnique({ where }) {
      const found = db.orders.get(where.id) || null;
      return hydrateOrder(found);
    },
    async findFirst({ where }) {
      for (const o of db.orders.values()) {
        if (matchOrderWhere(o, where)) return hydrateOrder(o);
      }
      return null;
    },
    async findMany({ where }) {
      const res = [];
      for (const o of db.orders.values()) {
        if (matchOrderWhere(o, where)) res.push(hydrateOrder(o));
      }
      return res;
    },
    async update({ where, data }) {
      const existing = db.orders.get(where.id);
      if (!existing) throw new Error("Order not found");
      const updated = { ...existing, ...data, updatedAt: new Date() };
      db.orders.set(where.id, updated);
      return hydrateOrder(updated);
    },
  },
  dispute: {
    async findUnique({ where }) {
      const d = db.disputes.get(where.id) || null;
      if (!d) return null;
      return { ...d, order: hydrateOrder(db.orders.get(d.orderId)) };
    },
    async create({ data }) {
      for (const existing of db.disputes.values()) {
        if (existing.orderId === data.orderId) {
          const err = new Error("Unique constraint failed on Dispute.orderId");
          err.code = "P2002";
          throw err;
        }
      }
      const id = `disp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const record = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
      db.disputes.set(id, record);
      return record;
    },
    async update({ where, data }) {
      const existing = db.disputes.get(where.id);
      if (!existing) throw new Error("Dispute not found");
      const updated = { ...existing, ...data, updatedAt: new Date() };
      db.disputes.set(where.id, updated);
      return updated;
    },
  },
  deliveryCode: {
    async update({ where, data }) {
      const existing = db.deliveryCodes.get(where.orderId);
      if (!existing) throw new Error("DeliveryCode not found");
      const updated = { ...existing, ...data };
      db.deliveryCodes.set(where.orderId, updated);
      return updated;
    },
  },
  payout: {
    async create({ data }) {
      const id = data.id || `po_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const rec = { ...data, id, createdAt: new Date() };
      db.payouts.set(rec.reference, rec);
      return rec;
    },
    async update({ where, data }) {
      const existing = db.payouts.get(where.reference);
      if (!existing) throw new Error("Payout not found");
      const updated = { ...existing, ...data };
      db.payouts.set(where.reference, updated);
      return updated;
    },
  },
  refund: {
    async create({ data }) {
      const id = `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const rec = { id, ...data, createdAt: new Date() };
      db.refunds.set(id, rec);
      return rec;
    },
  },
  escrowLedger: {
    async create({ data }) {
      const rec = { id: `led_${db.escrowLedger.length + 1}`, ...data, createdAt: new Date() };
      db.escrowLedger.push(rec);
      return rec;
    },
  },
  report: {
    async findMany() {
      return [];
    },
  },
  activityLog: {
    async create({ data }) {
      db.activityLogs.push(data);
      return data;
    },
  },
  async $transaction(arg) {
    if (typeof arg === "function") {
      return await arg(mockPrisma);
    }
    return await Promise.all(arg);
  },
};

// Lightweight TS module loader with @/ alias + mock injection
const moduleCache = new Map();

function loadTsModule(relPathFromSrc) {
  const fullPath = path.join(SRC, relPathFromSrc);
  if (moduleCache.has(fullPath)) return moduleCache.get(fullPath).exports;

  const source = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  moduleCache.set(fullPath, mod);

  const customRequire = (id) => {
    if (id === "@/lib/prisma") return { prisma: mockPrisma };
    if (id === "@/lib/auth") {
      return {
        getSession: async () => currentSession,
        verifyCronOrAdminAuth: async (req) => {
          const authHeader = req.headers.get("authorization") || "";
          if (authHeader === `Bearer ${process.env.CRON_SECRET}`) return { authorized: true };
          if (currentSession && ["ADMIN", "SUPERADMIN"].includes(currentSession.role)) return { authorized: true };
          return { authorized: false };
        },
      };
    }
    if (id === "@/lib/notifications") {
      return {
        createNotification: async (n) => {
          db.notifications.push(n);
          return n;
        },
        notifyAllSuperAdmins: async (n) => {
          db.notifications.push({ ...n, target: "SUPERADMINS" });
          return n;
        },
      };
    }
    if (id === "@/lib/email/notification-service") {
      return {
        notificationService: new Proxy(
          {},
          {
            get: (_, prop) => async (payload) => {
              db.emails.push({ event: String(prop), payload });
              return { ok: true };
            },
          }
        ),
      };
    }
    if (id === "@/lib/user-campus") {
      return { getUserCampus: async () => ({ id: "camp_1", name: "UNILAG", city: "Lagos" }) };
    }
    if (id === "next/server") {
      return {
        NextResponse: {
          json(body, init) {
            return {
              status: init?.status || 200,
              ok: (init?.status || 200) >= 200 && (init?.status || 200) < 300,
              async json() {
                return body;
              },
              body,
            };
          },
        },
      };
    }
    if (id.startsWith("@/")) {
      const target = id.slice(2);
      const candidates = [
        `${target}.ts`,
        `${target}.tsx`,
        path.join(target, "index.ts"),
      ];
      for (const c of candidates) {
        if (fs.existsSync(path.join(SRC, c))) {
          return loadTsModule(c);
        }
      }
    }
    return require(id);
  };

  const fn = new Function("exports", "require", "module", "__filename", "__dirname", transpiled);
  fn(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

function makeRequest(body = {}, headers = {}) {
  const headerMap = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    async json() {
      return body;
    },
    headers: {
      get(k) {
        return headerMap.get(k.toLowerCase()) || null;
      },
    },
  };
}

function seedOrder(overrides = {}) {
  const id = overrides.id || `ord_${Math.random().toString(36).slice(2, 8)}`;
  const orderNumber = overrides.orderNumber || `OJA-${Math.floor(100000 + Math.random() * 899999)}`;
  const order = {
    id,
    orderNumber,
    tx_ref: overrides.tx_ref || `tx_${orderNumber}`,
    buyerId: "user_buyer_1",
    buyerName: "Test Buyer",
    buyerEmail: "buyer@unilag.edu.ng",
    buyerPhone: "08012345678",
    deliveryAddress: "UNILAG New Hall Gate",
    deliveryMethod: "SAFE_MEETUP_POINT",
    vendorId: "vendor_1",
    status: "CONFIRMED",
    totalAmount: 25500,
    subtotal: 25000,
    fee_amount: 500,
    fee_percent: 2,
    commission: 1250,
    seller_amount: 23750,
    currency: "NGN",
    escrow_mode: "escrow",
    escrow_status: "paid_held",
    paid_at: new Date(Date.now() - 2 * 3600000),
    delivered_at: null,
    confirmed_at: null,
    dispute_deadline: null,
    auto_release_at: null,
    released_at: null,
    flw_transaction_id: "flw_tx_12345",
    createdAt: new Date(Date.now() - 3 * 3600000),
    updatedAt: new Date(),
    vendor: {
      id: "vendor_1",
      userId: "user_vendor_1",
      storeName: "Campus Tech Hub",
      slug: "campus-tech-hub",
      whatsapp: "08099887766",
      sellerType: "student",
      payoutDelayHours: 24,
      isTrustedSeller: true,
      strikesCount: 0,
      bankCode: "058",
      bankAccountNumber: "0123456789",
      bankAccountName: "Campus Tech Hub",
      bankVerified: true,
      sellerBankAccount: {
        bankCode: "058",
        bankName: "GTBank",
        accountNumber: "0123456789",
        accountName: "Campus Tech Hub",
        verified: true,
      },
      user: { email: "vendor@unilag.edu.ng", fullName: "Vendor One" },
    },
    ...overrides,
  };
  db.orders.set(order.id, order);
  return order;
}

function seedDeliveryCode(orderId, code = "482910") {
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  db.deliveryCodes.set(orderId, {
    id: `dc_${orderId}`,
    orderId,
    codeHash: `${hash}|encrypted_stub`,
    expiresAt: new Date(Date.now() + 7 * 24 * 3600000),
    attempts: 0,
    locked: false,
  });
  return code;
}

const results = [];
function test(name, condition, detail = "") {
  results.push({ name, passed: Boolean(condition), detail });
  if (condition) {
    console.log(`  PASS: ${name}`);
  } else {
    console.error(`  FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function run() {
  console.log("\n=== DISPUTE WINDOW END-TO-END INTEGRATION TESTS ===\n");

  const verifyCodeRoute = loadTsModule("app/api/escrow/verify-delivery-code/route.ts");
  const openDisputeRoute = loadTsModule("app/api/disputes/open/route.ts");
  const respondDisputeRoute = loadTsModule("app/api/disputes/[id]/respond/route.ts");
  const resolveDisputeRoute = loadTsModule("app/api/disputes/resolve/route.ts");
  const releaseFundsRoute = loadTsModule("app/api/escrow/release-funds/route.ts");
  const cronReleaseRoute = loadTsModule("app/api/escrow/cron-auto-release/route.ts");
  const escrowLib = loadTsModule("lib/escrow.ts");

  // --------------------------------------------------------------------------
  // SUITE 1: Handover code verification starts a 24h dispute window
  // --------------------------------------------------------------------------
  console.log("Suite 1: Handover verification & 24h window initialization");
  resetDb();
  {
    const order = seedOrder();
    const code = seedDeliveryCode(order.id, "654321");
    currentSession = { id: "user_vendor_1", email: "vendor@unilag.edu.ng", role: "VENDOR" };

    const res = await verifyCodeRoute.POST(makeRequest({ orderId: order.id, code }));
    const data = await res.json();
    const saved = db.orders.get(order.id);
    const windowHours = saved.dispute_deadline
      ? (new Date(saved.dispute_deadline).getTime() - new Date(saved.delivered_at).getTime()) / 3600000
      : 0;

    test("1.1 Handover verification returns 200 success", res.status === 200 && data.success === true, `status=${res.status}`);
    test("1.2 Sets delivered_at and exact 24h dispute_deadline", Math.abs(windowHours - 24) < 0.01, `windowHours=${windowHours}`);
    test("1.3 Sets auto_release_at on order", Boolean(saved.auto_release_at), `auto_release_at=${saved.auto_release_at}`);
    test("1.4 Response includes snake_case dispute_deadline & delivered_at for VendorOrdersClient", Boolean(data.dispute_deadline && data.delivered_at), `keys=${Object.keys(data).join(",")}`);
    test("1.5 Payout is NOT eligible immediately after handover (within 24h window)", escrowLib.calculateEffectivePayoutEligibility(saved, saved.vendor).isEligible === false);
  }

  // --------------------------------------------------------------------------
  // SUITE 2: Opening disputes — valid & invalid order states
  // --------------------------------------------------------------------------
  console.log("\nSuite 2: Opening disputes across lifecycle & window boundaries");
  resetDb();
  {
    // 2.1 Unpaid pending order cannot be disputed
    const unpaid = seedOrder({ escrow_status: "pending", paid_at: null, status: "PENDING" });
    currentSession = { id: "user_buyer_1", email: "buyer@unilag.edu.ng", role: "BUYER" };
    const rUnpaid = await openDisputeRoute.POST(makeRequest({
      orderId: unpaid.id,
      reason: "VENDOR_NO_SHOW",
      description: "Trying to dispute unpaid order",
    }));
    test("2.1 Rejects dispute on unpaid (pending) order", rUnpaid.status === 400, `status=${rUnpaid.status}`);

    // 2.2 Non-escrow (direct) order cannot open escrow dispute
    const directOrder = seedOrder({
      escrow_mode: "direct",
      escrow_status: "confirmed",
      delivered_at: new Date(Date.now() - 2 * 3600000),
      dispute_deadline: new Date(Date.now() + 22 * 3600000),
    });
    const rDirect = await openDisputeRoute.POST(makeRequest({
      orderId: directOrder.id,
      reason: "DEFECTIVE_OR_DAMAGED",
      description: "Trying to open escrow dispute on direct order",
    }));
    test("2.2 Rejects escrow dispute on direct (non-escrow) order", rDirect.status === 400, `status=${rDirect.status}`);

    // 2.3 Before handover (paid_held): item condition rejected, VENDOR_NO_SHOW allowed
    const paidHeld = seedOrder({ escrow_status: "paid_held", delivered_at: null });
    const rCondBefore = await openDisputeRoute.POST(makeRequest({
      orderId: paidHeld.id,
      reason: "DEFECTIVE_OR_DAMAGED",
      description: "Item not handed over yet",
    }));
    test("2.3 Rejects item-condition dispute before handover (paid_held)", rCondBefore.status === 400, `status=${rCondBefore.status}`);

    const rNoShowBefore = await openDisputeRoute.POST(makeRequest({
      orderId: paidHeld.id,
      reason: "VENDOR_NO_SHOW",
      description: "Vendor failed to show up at meetup point after 2 hours",
    }));
    test("2.4 Permits VENDOR_NO_SHOW dispute while paid_held", rNoShowBefore.status === 200, `status=${rNoShowBefore.status}`);

    // 2.5 Order lookup by orderNumber (e.g. /orders/OJA-123456) must work!
    const byNum = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 5 * 3600000),
      dispute_deadline: new Date(Date.now() + 19 * 3600000),
    });
    const rByNum = await openDisputeRoute.POST(makeRequest({
      orderId: byNum.orderNumber,
      reason: "ITEM_NOT_AS_DESCRIBED",
      description: "Screen has dead pixels not disclosed in listing",
    }));
    test("2.5 Opens dispute when passed orderNumber instead of cuid", rByNum.status === 200, `status=${rByNum.status} err=${rByNum.body?.error}`);

    // 2.6 Duplicate dispute on same order rejected with 400 (never 500)
    const rDup = await openDisputeRoute.POST(makeRequest({
      orderId: byNum.id,
      reason: "ITEM_NOT_AS_DESCRIBED",
      description: "Duplicate dispute attempt",
    }));
    test("2.6 Rejects duplicate dispute cleanly with 400", rDup.status === 400, `status=${rDup.status}`);

    // 2.7 Admin notification link points to existing /admin/escrow route (NOT 404 /admin/disputes)
    const adminNotif = db.notifications.find((n) => n.target === "SUPERADMINS");
    test("2.7 Superadmin notification link points to /admin/escrow", adminNotif?.link === "/admin/escrow", `link=${adminNotif?.link}`);

    // 2.8 Whitespace-only description or invalid reason rejected
    const freshOrder = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 1 * 3600000),
      dispute_deadline: new Date(Date.now() + 23 * 3600000),
    });
    const rBlank = await openDisputeRoute.POST(makeRequest({
      orderId: freshOrder.id,
      reason: "DEFECTIVE_OR_DAMAGED",
      description: "     ",
    }));
    test("2.8 Rejects whitespace-only dispute description", rBlank.status === 400, `status=${rBlank.status}`);

    const rBadReason = await openDisputeRoute.POST(makeRequest({
      orderId: freshOrder.id,
      reason: "BOGUS_REASON",
      description: "Valid description text here",
    }));
    test("2.9 Rejects invalid dispute reason enum", rBadReason.status === 400, `status=${rBadReason.status}`);
  }

  // --------------------------------------------------------------------------
  // SUITE 3: Exact 24h Window Boundary & Expiration Enforcement
  // --------------------------------------------------------------------------
  console.log("\nSuite 3: Exact 24h window boundary & expiration enforcement");
  resetDb();
  {
    currentSession = { id: "user_buyer_1", email: "buyer@unilag.edu.ng", role: "BUYER" };

    // 3.1 23h 59m post-handover (1 minute remaining) -> ALLOWED
    const almostExpired = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - (24 * 3600000 - 60000)),
      dispute_deadline: new Date(Date.now() + 60000),
    });
    const rInside = await openDisputeRoute.POST(makeRequest({
      orderId: almostExpired.id,
      reason: "DEFECTIVE_OR_DAMAGED",
      description: "Charger stopped working within 24 hours",
    }));
    test("3.1 Permits dispute 1 minute before 24h deadline expires", rInside.status === 200, `status=${rInside.status}`);

    // 3.2 24h 01m post-handover (1 minute expired) -> REJECTED for item condition
    const justExpired = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - (24 * 3600000 + 60000)),
      dispute_deadline: new Date(Date.now() - 60000),
    });
    const rExpiredItem = await openDisputeRoute.POST(makeRequest({
      orderId: justExpired.id,
      reason: "DEFECTIVE_OR_DAMAGED",
      description: "Opened after 24h window closed",
    }));
    test("3.2 Rejects item-condition dispute 1 minute after 24h deadline", rExpiredItem.status === 400, `status=${rExpiredItem.status}`);

    // 3.3 CRITICAL: VENDOR_NO_SHOW must ALSO be rejected on delivered order after 24h deadline!
    const rExpiredNoShow = await openDisputeRoute.POST(makeRequest({
      orderId: justExpired.id,
      reason: "VENDOR_NO_SHOW",
      description: "Attempting to bypass expired 24h window with VENDOR_NO_SHOW",
    }));
    test("3.3 Blocks VENDOR_NO_SHOW bypass after 24h window expires on delivered order", rExpiredNoShow.status === 400, `status=${rExpiredNoShow.status}`);

    // 3.4 Custom extended dispute_deadline (36h) must block payout eligibility at 25h
    const extendedOrder = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 25 * 3600000),
      dispute_deadline: new Date(Date.now() + 11 * 3600000),
    });
    const eligExtended = escrowLib.calculateEffectivePayoutEligibility(extendedOrder, extendedOrder.vendor);
    test("3.4 Payout eligibility respects explicit dispute_deadline beyond 24h", eligExtended.isEligible === false, `isEligible=${eligExtended.isEligible}`);

    // 3.5 payout_pending & released orders cannot open disputes
    const queuedOrder = seedOrder({
      escrow_status: "payout_pending",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 2 * 3600000),
      dispute_deadline: new Date(Date.now() + 22 * 3600000),
    });
    const rQueued = await openDisputeRoute.POST(makeRequest({
      orderId: queuedOrder.id,
      reason: "DEFECTIVE_OR_DAMAGED",
      description: "Trying to dispute after already confirming satisfaction",
    }));
    test("3.5 Rejects dispute after buyer already approved payout (payout_pending)", rQueued.status === 400, `status=${rQueued.status}`);

    // 3.6 Unauthorized user (different buyer) rejected with 403
    currentSession = { id: "user_attacker", email: "attacker@unilag.edu.ng", role: "BUYER" };
    const rAuth = await openDisputeRoute.POST(makeRequest({
      orderId: extendedOrder.id,
      reason: "DEFECTIVE_OR_DAMAGED",
      description: "Malicious third-party dispute attempt",
    }));
    test("3.6 Rejects non-owner buyer with 403 Forbidden", rAuth.status === 403, `status=${rAuth.status}`);
  }

  // --------------------------------------------------------------------------
  // SUITE 4: Active Dispute Freezes Early Release & Cron Auto-Release
  // --------------------------------------------------------------------------
  console.log("\nSuite 4: Active dispute freezes payout & auto-release + full resolution flow");
  resetDb();
  {
    const order = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 10 * 3600000),
      dispute_deadline: new Date(Date.now() + 14 * 3600000),
    });

    // Open dispute as buyer
    currentSession = { id: "user_buyer_1", email: "buyer@unilag.edu.ng", role: "BUYER" };
    const rOpen = await openDisputeRoute.POST(makeRequest({
      orderId: order.id,
      reason: "WRONG_ITEM_DELIVERED",
      description: "Received size 40 sneakers instead of size 44",
    }));
    const openData = await rOpen.json();
    test("4.1 Buyer opens dispute and freezes order in 'disputed' status", rOpen.status === 200 && db.orders.get(order.id).escrow_status === "disputed");

    // Attempt release-funds while disputed -> MUST BLOCK
    const rRelease = await releaseFundsRoute.POST(makeRequest({ orderId: order.id, buyerConfirmed: true }));
    test("4.2 release-funds strictly blocked while dispute is active", rRelease.status === 400, `status=${rRelease.status}`);

    // Fast-forward delivered_at to 72h ago and run cron-auto-release -> MUST SKIP
    db.orders.get(order.id).delivered_at = new Date(Date.now() - 72 * 3600000);
    db.orders.get(order.id).dispute_deadline = new Date(Date.now() - 48 * 3600000);
    const rCron = await cronReleaseRoute.POST(makeRequest({}, { authorization: `Bearer ${process.env.CRON_SECRET}` }));
    const cronData = await rCron.json();
    test("4.3 cron-auto-release does NOT release disputed order even after 72h", cronData.releasedCount === 0 && db.orders.get(order.id).escrow_status === "disputed", `released=${cronData.releasedCount}`);

    // Seller responds -> moves dispute to under_review + notifies /admin/escrow
    currentSession = { id: "user_vendor_1", email: "vendor@unilag.edu.ng", role: "VENDOR" };
    db.notifications.length = 0;
    const rRespond = await respondDisputeRoute.POST(
      makeRequest({ responseText: "I can swap for size 44 or refund partially" }),
      { params: { id: openData.disputeId } }
    );
    const respondData = await rRespond.json();
    const respondAdminNotif = db.notifications.find((n) => n.target === "SUPERADMINS");
    test("4.4 Seller response transitions dispute to under_review", rRespond.status === 200 && respondData.status === "under_review");
    test("4.5 Seller response notifies superadmins with /admin/escrow link", respondAdminNotif?.link === "/admin/escrow", `link=${respondAdminNotif?.link}`);

    // Admin resolves with refund -> updates dispute, order, refund, escrowLedger
    currentSession = { id: "user_admin_1", email: "admin@oja.com", role: "SUPERADMIN" };
    const rResolve = await resolveDisputeRoute.POST(makeRequest({
      disputeId: openData.disputeId,
      resolution: "refund",
      resolutionNotes: "Verified wrong size delivered — full refund granted",
    }));
    const resolveData = await rResolve.json();
    test("4.6 Admin resolves dispute with full refund", rResolve.status === 200 && resolveData.status === "resolved_refund");
    test("4.7 Order status updated to CANCELLED / refunded and ledger recorded", db.orders.get(order.id).escrow_status === "refunded" && db.escrowLedger.some((l) => l.type === "refund_out"));

    // Double-resolve rejected
    const rDoubleResolve = await resolveDisputeRoute.POST(makeRequest({
      disputeId: openData.disputeId,
      resolution: "release",
    }));
    test("4.8 Re-resolving already closed dispute rejected with 400", rDoubleResolve.status === 400, `status=${rDoubleResolve.status}`);
  }

  // --------------------------------------------------------------------------
  // SUITE 5: Non-disputed order auto-releases cleanly AFTER 24h (student) / 48h (guest)
  // --------------------------------------------------------------------------
  console.log("\nSuite 5: Cron auto-release timing (24h student, 48h guest)");
  resetDb();
  {
    // Student order at 23h -> skipped; at 25h -> released
    const stu23 = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 23 * 3600000),
      dispute_deadline: new Date(Date.now() + 1 * 3600000),
    });
    const stu25 = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 25 * 3600000),
      dispute_deadline: new Date(Date.now() - 1 * 3600000),
    });
    const guest30 = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 30 * 3600000),
      dispute_deadline: new Date(Date.now() - 6 * 3600000),
      vendor: {
        ...seedOrder({ id: "tmp_drop" }).vendor,
        id: "vendor_guest",
        sellerType: "guest",
        payoutDelayHours: 48,
      },
    });
    db.orders.delete("tmp_drop");

    const rCron = await cronReleaseRoute.POST(makeRequest({}, { authorization: `Bearer ${process.env.CRON_SECRET}` }));
    const cronData = await rCron.json();
    test("5.1 Cron releases ONLY the student order past 24h (skips 23h student & 30h guest)", cronData.releasedCount === 1 && cronData.skippedCount === 2, `released=${cronData.releasedCount} skipped=${cronData.skippedCount}`);
    test("5.2 25h student order is now 'released'", db.orders.get(stu25.id).escrow_status === "released");
    test("5.3 23h student order remains 'confirmed' (window active)", db.orders.get(stu23.id).escrow_status === "confirmed");
    test("5.4 30h guest order remains 'confirmed' (48h guest hold active)", db.orders.get(guest30.id).escrow_status === "confirmed");
  }

  // --------------------------------------------------------------------------
  // SUITE 6: Shared UI/API evaluateDisputeWindow State Matrix (24h Window)
  // --------------------------------------------------------------------------
  console.log("\nSuite 6: Canonical evaluateDisputeWindow UI & API state matrix");
  {
    const disputeWindowLib = loadTsModule("lib/dispute-window.ts");
    const now = new Date();

    const sPending = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "escrow", escrow_status: "pending", status: "PENDING" }, now);
    test("6.1 UI hides dispute button on unpaid (pending) order", sPending.canOpenDispute === false);

    const sDirect = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "direct", escrow_status: "confirmed", delivered_at: new Date(now.getTime() - 3600000) }, now);
    test("6.2 UI hides dispute button on direct (non-escrow) order", sDirect.canOpenDispute === false);

    const sPaidHeld = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "escrow", escrow_status: "paid_held" }, now);
    test("6.3 UI on paid_held allows ONLY VENDOR_NO_SHOW", sPaidHeld.canOpenDispute === true && sPaidHeld.allowedReasons.length === 1 && sPaidHeld.allowedReasons[0] === "VENDOR_NO_SHOW");

    const sActive24 = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "escrow", escrow_status: "confirmed", delivered_at: new Date(now.getTime() - 6 * 3600000) }, now);
    const hrsLeft = sActive24.remainingMs / 3600000;
    test("6.4 UI computes 24h fallback deadline (18h left at 6h post-handover)", sActive24.canOpenDispute === true && !sActive24.isExpired && Math.abs(hrsLeft - 18) < 0.05 && sActive24.allowedReasons.length === 5, `hrsLeft=${hrsLeft}`);

    const sExpired24 = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "escrow", escrow_status: "confirmed", delivered_at: new Date(now.getTime() - 25 * 3600000) }, now);
    test("6.5 UI closes dispute button immediately once 24h elapses", sExpired24.canOpenDispute === false && sExpired24.isExpired === true && sExpired24.remainingMs === 0);

    const sPayoutPending = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "escrow", escrow_status: "payout_pending", delivered_at: new Date(now.getTime() - 2 * 3600000) }, now);
    test("6.6 UI hides dispute button when payout_pending", sPayoutPending.canOpenDispute === false);

    const sReleased = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "escrow", escrow_status: "released", delivered_at: new Date(now.getTime() - 2 * 3600000) }, now);
    test("6.7 UI hides dispute button when released", sReleased.canOpenDispute === false);

    const sDisputed = disputeWindowLib.evaluateDisputeWindow({ escrow_mode: "escrow", escrow_status: "disputed", dispute: { id: "d1", status: "open" } }, now);
    test("6.8 UI hides dispute button when already disputed", sDisputed.canOpenDispute === false);
  }

  // --------------------------------------------------------------------------
  // SUITE 7: Admin Split/Release Resolutions, Admin Override & Lockout Fields
  // --------------------------------------------------------------------------
  console.log("\nSuite 7: Admin split/release resolutions, expired override & delivery code lockout");
  resetDb();
  {
    // 7.1 Admin override on expired delivered order succeeds
    const expiredOrd = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 30 * 3600000),
      dispute_deadline: new Date(Date.now() - 6 * 3600000),
    });
    currentSession = { id: "user_admin_1", email: "admin@oja.com", role: "SUPERADMIN" };
    const rAdminOpen = await openDisputeRoute.POST(makeRequest({
      orderId: expiredOrd.id,
      reason: "OTHER",
      description: "Admin mediation override after offline buyer report",
    }));
    const adminOpenData = await rAdminOpen.json();
    test("7.1 Admin can open mediation dispute even after 24h deadline", rAdminOpen.status === 200 && Boolean(adminOpenData.disputeId), `status=${rAdminOpen.status}`);

    // 7.2 Admin resolves with SPLIT (15000 refund / 10000 seller release)
    const rSplit = await resolveDisputeRoute.POST(makeRequest({
      disputeId: adminOpenData.disputeId,
      resolution: "split",
      refundAmount: 15000,
      sellerReleaseAmount: 10000,
      resolutionNotes: "Partial damage agreed by both parties",
    }));
    const splitData = await rSplit.json();
    test("7.2 Admin split resolution updates order to 'split' & writes both ledger entries", rSplit.status === 200 && splitData.status === "resolved_split" && db.orders.get(expiredOrd.id).escrow_status === "split" && db.escrowLedger.length === 2);

    // 7.3 Non-admin blocked from resolving disputes (403)
    const ord2 = seedOrder({
      escrow_status: "confirmed",
      status: "DELIVERED",
      delivered_at: new Date(Date.now() - 2 * 3600000),
      dispute_deadline: new Date(Date.now() + 22 * 3600000),
    });
    currentSession = { id: "user_buyer_1", email: "buyer@unilag.edu.ng", role: "BUYER" };
    const rOpen2 = await openDisputeRoute.POST(makeRequest({
      orderId: ord2.id,
      reason: "ITEM_NOT_AS_DESCRIBED",
      description: "Color does not match product photos",
    }));
    const open2Data = await rOpen2.json();
    const rBuyerResolve = await resolveDisputeRoute.POST(makeRequest({
      disputeId: open2Data.disputeId,
      resolution: "refund",
    }));
    test("7.3 Non-admin cannot resolve dispute (403 Forbidden)", rBuyerResolve.status === 403, `status=${rBuyerResolve.status}`);

    // 7.4 Admin resolves in seller's favor ('release')
    currentSession = { id: "user_admin_1", email: "admin@oja.com", role: "ADMIN" };
    const rRelease = await resolveDisputeRoute.POST(makeRequest({
      disputeId: open2Data.disputeId,
      resolution: "release",
      resolutionNotes: "Item matches listing description and photos",
    }));
    test("7.4 Admin release resolution marks order 'released' and creates payout", rRelease.status === 200 && db.orders.get(ord2.id).escrow_status === "released" && db.payouts.size === 1);

    // 7.5 5-attempt failed delivery code lockout returns BOTH locked & isLocked
    const lockOrd = seedOrder({ escrow_status: "paid_held" });
    seedDeliveryCode(lockOrd.id, "999888");
    currentSession = { id: "user_vendor_1", email: "vendor@unilag.edu.ng", role: "VENDOR" };
    let lastRes;
    for (let i = 0; i < 5; i++) {
      lastRes = await verifyCodeRoute.POST(makeRequest({ orderId: lockOrd.id, code: "111111" }));
    }
    const lockData = await lastRes.json();
    test("7.5 5th wrong delivery code locks code and returns both locked & isLocked", lastRes.status === 423 && lockData.locked === true && lockData.isLocked === true, `status=${lastRes.status}`);
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n=== SUMMARY: ${passed} PASSED, ${failed} FAILED (out of ${results.length}) ===\n`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("Fatal test harness error:", err);
  process.exit(1);
});
