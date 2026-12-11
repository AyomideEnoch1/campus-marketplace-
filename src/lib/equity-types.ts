export type EquityCurrency = "NGN" | "USD";
export type RecordStatus = "DRAFT" | "PUBLISHED";
export type GrantType = "COMMON" | "ISO" | "NSO" | "RSU";

export interface ShareClass {
  id: string;
  name: string; // e.g., "Common Stock", "Seed Preferred", "Series A Preferred"
  type: "COMMON" | "PREFERRED";
  liquidationPrefMultiple: number; // e.g., 1 for 1x, 0 for Common
  participating: boolean;
  seniority: number; // 1 = highest priority (latest preferred), higher number = junior
}

export interface CompanyEquitySetup {
  companyName: string;
  currency: EquityCurrency;
  authorizedShares: number;
  founderCommonShares: number;
  optionPoolShares: number;
  currentPricePerShare: number;
  allowScenarioSimulator: boolean;
  shareClasses: ShareClass[];
  updatedAt: string;
}

export interface FundingRound {
  id: string;
  name: string; // e.g., "Pre-Seed", "Seed", "Series A"
  date: string; // YYYY-MM-DD
  preMoneyValuation: number;
  amountRaised: number;
  pricePerShare: number;
  newSharesIssued: number;
  shareClassId: string;
  status: RecordStatus;
  notes?: string;
}

export interface InvestorRecord {
  id: string;
  name: string;
  email: string;
  amountInvested: number;
  date: string; // YYYY-MM-DD
  roundId: string;
  pricePerShare: number;
  shares: number;
  shareClassId: string;
  liquidationPrefMultiple: number;
  participating: boolean;
  status: RecordStatus;
  notes?: string;
}

export interface EmployeeGrant {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  grantType: GrantType;
  shares: number;
  exercisedShares: number;
  strikePrice: number;
  vestingStartDate: string; // YYYY-MM-DD
  vestingMonths: number; // e.g., 48
  cliffMonths: number; // e.g., 12
  vestingEndDate?: string | null; // Optional termination / pause date
  status: RecordStatus;
  notes?: string;
}

export interface EquityAuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorEmail: string;
  action: string; // e.g. "UPDATED_SETUP", "CREATED_GRANT", "PUBLISHED_ROUND"
  entityType: "SETUP" | "ROUND" | "INVESTOR" | "EMPLOYEE";
  entityName: string;
  summary: string;
}

export interface EquityLedgerState {
  setup: CompanyEquitySetup;
  rounds: FundingRound[];
  investors: InvestorRecord[];
  employees: EmployeeGrant[];
  auditLog: EquityAuditEntry[];
}

export interface ValidationIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
}

export interface VestingMilestone {
  date: string;
  label: string;
  cumulativeVested: number;
  percentVested: number;
  isReached: boolean;
}

export interface EmployeeStatementView {
  kind: "employee";
  companyName: string;
  currency: EquityCurrency;
  asOfDate: string;
  allowScenarioSimulator: boolean;
  isPreview: boolean;
  grant: EmployeeGrant;
  ownershipPercent: number;
  totalFullyDilutedShares: number;
  currentPricePerShare: number;
  vestedShares: number;
  unvestedShares: number;
  exercisedShares: number;
  vestedUnexercisedShares: number;
  percentVested: number;
  currentGrossValue: number;
  vestedGrossValue: number;
  costToExerciseAll: number;
  costToExerciseVested: number;
  netVestedValue: number;
  nextVestDate: string | null;
  nextVestShares: number;
  cliffDate: string;
  fullyVestedDate: string;
  timeline: VestingMilestone[];
  /** Minimal aggregate waterfall parameters for client-side hypothetical slider (no peer data leaked) */
  waterfallContext: {
    totalFullyDilutedShares: number;
    preferredOverhang: number;
    preferredShares: number;
    participatingPrefOverhang: number;
  };
}

export interface RoundDilutionPoint {
  roundId: string;
  roundName: string;
  date: string;
  totalSharesAfter: number;
  stakePercent: number;
  impliedValue: number;
}

export interface InvestorStatementView {
  kind: "investor";
  companyName: string;
  currency: EquityCurrency;
  asOfDate: string;
  allowScenarioSimulator: boolean;
  isPreview: boolean;
  investor: InvestorRecord;
  roundName: string;
  shareClassName: string;
  ownershipPercent: number;
  totalFullyDilutedShares: number;
  currentPricePerShare: number;
  currentValue: number;
  moic: number;
  unrealizedGain: number;
  dilutionHistory: RoundDilutionPoint[];
  waterfallContext: {
    totalFullyDilutedShares: number;
    preferredOverhang: number;
    preferredShares: number;
    participatingPrefOverhang: number;
  };
}

export type EquityStatementPayload =
  | EmployeeStatementView
  | InvestorStatementView;
