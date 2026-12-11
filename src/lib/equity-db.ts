import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import type {
  CompanyEquitySetup,
  EmployeeGrant,
  EquityAuditEntry,
  EquityLedgerState,
  FundingRound,
  InvestorRecord,
} from "@/lib/equity-types";

const KEYS = {
  setup: "equity:company_setup",
  rounds: "equity:rounds",
  investors: "equity:investors",
  employees: "equity:employees",
  auditLog: "equity:audit_log",
} as const;

export const DEFAULT_EQUITY_SETUP: CompanyEquitySetup = {
  companyName: "Ọjà Campus Market Square",
  currency: "NGN",
  authorizedShares: 10_000_000,
  founderCommonShares: 7_500_000,
  optionPoolShares: 1_500_000,
  currentPricePerShare: 10,
  allowScenarioSimulator: true,
  shareClasses: [
    {
      id: "cls-common",
      name: "Common Stock",
      type: "COMMON",
      liquidationPrefMultiple: 0,
      participating: false,
      seniority: 99,
    },
    {
      id: "cls-seed-pref",
      name: "Seed Preferred",
      type: "PREFERRED",
      liquidationPrefMultiple: 1,
      participating: false,
      seniority: 1,
    },
  ],
  updatedAt: new Date().toISOString(),
};

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getEquityLedger(): Promise<EquityLedgerState> {
  const rows = await prisma.siteSetting.findMany({
    where: {
      key: { in: Object.values(KEYS) },
    },
  });

  const map = new Map(rows.map((r) => [r.key, r.value]));

  const setup = safeParseJson<CompanyEquitySetup>(
    map.get(KEYS.setup),
    DEFAULT_EQUITY_SETUP
  );
  const rounds = safeParseJson<FundingRound[]>(map.get(KEYS.rounds), []);
  const investors = safeParseJson<InvestorRecord[]>(map.get(KEYS.investors), []);
  const employees = safeParseJson<EmployeeGrant[]>(map.get(KEYS.employees), []);
  const auditLog = safeParseJson<EquityAuditEntry[]>(map.get(KEYS.auditLog), []);

  return {
    setup: {
      ...DEFAULT_EQUITY_SETUP,
      ...setup,
      shareClasses:
        Array.isArray(setup.shareClasses) && setup.shareClasses.length > 0
          ? setup.shareClasses
          : DEFAULT_EQUITY_SETUP.shareClasses,
    },
    rounds: Array.isArray(rounds) ? rounds : [],
    investors: Array.isArray(investors) ? investors : [],
    employees: Array.isArray(employees) ? employees : [],
    auditLog: Array.isArray(auditLog) ? auditLog : [],
  };
}

async function upsertKey(key: string, value: unknown, description: string) {
  const serialized = JSON.stringify(value);
  await prisma.siteSetting.upsert({
    where: { key },
    create: { key, value: serialized, description },
    update: { value: serialized, description },
  });
}

export async function saveEquityKey(
  bucket: keyof typeof KEYS,
  value: unknown
): Promise<void> {
  const descriptions: Record<keyof typeof KEYS, string> = {
    setup: "Equity Calculator company setup and share classes",
    rounds: "Equity Calculator funding round history",
    investors: "Equity Calculator investor records",
    employees: "Equity Calculator employee equity grants",
    auditLog: "Equity Calculator immutable admin audit log",
  };
  await upsertKey(KEYS[bucket], value, descriptions[bucket]);
}

export async function appendEquityAudit(
  existingLog: EquityAuditEntry[],
  entry: Omit<EquityAuditEntry, "id" | "timestamp">
): Promise<EquityAuditEntry[]> {
  const next: EquityAuditEntry[] = [
    {
      id: `aud_${crypto.randomBytes(6).toString("hex")}`,
      timestamp: new Date().toISOString(),
      ...entry,
    },
    ...existingLog,
  ].slice(0, 250); // retain latest 250 audit records

  await saveEquityKey("auditLog", next);
  return next;
}
