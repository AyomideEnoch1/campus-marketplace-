import type {
  CompanyEquitySetup,
  EmployeeGrant,
  EmployeeStatementView,
  EquityLedgerState,
  InvestorRecord,
  InvestorStatementView,
  RoundDilutionPoint,
  ValidationIssue,
  VestingMilestone,
} from "@/lib/equity-types";

export function formatEquityMoney(amount: number, currency: "NGN" | "USD"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const symbol = currency === "USD" ? "$" : "₦";
  return `${symbol}${Math.round(safe).toLocaleString("en-US")}`;
}

export function formatSharePrice(price: number, currency: "NGN" | "USD"): string {
  const safe = Number.isFinite(price) ? price : 0;
  const symbol = currency === "USD" ? "$" : "₦";
  return `${symbol}${safe.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}`;
}

function addMonths(isoDate: string, months: number): Date {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return new Date();
  const target = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate())
  );
  return target;
}

function toIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function monthsBetween(startIso: string, endDate: Date): number {
  const start = new Date(`${startIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return 0;
  if (endDate.getTime() < start.getTime()) return 0;

  let months =
    (endDate.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (endDate.getUTCMonth() - start.getUTCMonth());
  if (endDate.getUTCDate() < start.getUTCDate()) {
    months -= 1;
  }
  return Math.max(0, months);
}

/**
 * Computes fully diluted share count & allocation breakdown for the cap table.
 */
export function computeCapTableSummary(
  state: EquityLedgerState,
  publishedOnly = false
) {
  const investors = publishedOnly
    ? state.investors.filter((i) => i.status === "PUBLISHED")
    : state.investors;
  const employees = publishedOnly
    ? state.employees.filter((e) => e.status === "PUBLISHED")
    : state.employees;

  const founderShares = Math.max(0, state.setup.founderCommonShares || 0);
  const investorShares = investors.reduce((s, i) => s + Math.max(0, i.shares || 0), 0);
  const grantedOptionShares = employees.reduce(
    (s, e) => s + Math.max(0, e.shares || 0),
    0
  );
  const optionPoolShares = Math.max(0, state.setup.optionPoolShares || 0);
  const remainingOptionPool = optionPoolShares - grantedOptionShares;

  // Fully diluted includes founders + investors + full reserved option pool (or granted if over-allocated)
  const effectivePoolShares = Math.max(optionPoolShares, grantedOptionShares);
  const totalFullyDilutedShares =
    founderShares + investorShares + effectivePoolShares;

  const impliedValuation =
    totalFullyDilutedShares * (state.setup.currentPricePerShare || 0);

  return {
    founderShares,
    investorShares,
    grantedOptionShares,
    optionPoolShares,
    remainingOptionPool,
    totalFullyDilutedShares,
    impliedValuation,
  };
}

/**
 * Runs formal cap-table validation checks for Admin accuracy.
 */
export function validateEquityLedger(state: EquityLedgerState): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const summary = computeCapTableSummary(state, false);

  if (state.setup.authorizedShares <= 0) {
    issues.push({
      severity: "error",
      code: "INVALID_AUTHORIZED",
      message: "Authorized shares must be greater than zero.",
    });
  }

  if (summary.remainingOptionPool < 0) {
    issues.push({
      severity: "error",
      code: "POOL_EXCEEDED",
      message: `Employee grants (${summary.grantedOptionShares.toLocaleString()}) exceed the reserved option pool (${summary.optionPoolShares.toLocaleString()}) by ${Math.abs(summary.remainingOptionPool).toLocaleString()} shares.`,
    });
  }

  if (summary.totalFullyDilutedShares > state.setup.authorizedShares) {
    issues.push({
      severity: "error",
      code: "EXCEEDS_AUTHORIZED",
      message: `Fully diluted shares (${summary.totalFullyDilutedShares.toLocaleString()}) exceed total authorized shares (${state.setup.authorizedShares.toLocaleString()}).`,
    });
  }

  if (state.setup.currentPricePerShare <= 0) {
    issues.push({
      severity: "warning",
      code: "ZERO_PPS",
      message: "Current price per share is 0 — live valuations will display as 0 until updated.",
    });
  }

  for (const grant of state.employees) {
    if (grant.cliffMonths > grant.vestingMonths) {
      issues.push({
        severity: "error",
        code: "INVALID_CLIFF",
        message: `${grant.name}: cliff (${grant.cliffMonths} mo) cannot exceed total vesting schedule (${grant.vestingMonths} mo).`,
      });
    }
    if (grant.exercisedShares > grant.shares) {
      issues.push({
        severity: "error",
        code: "EXERCISED_OVER_GRANT",
        message: `${grant.name}: exercised shares (${grant.exercisedShares.toLocaleString()}) exceed granted shares (${grant.shares.toLocaleString()}).`,
      });
    }
  }

  const draftCount =
    state.rounds.filter((r) => r.status === "DRAFT").length +
    state.investors.filter((i) => i.status === "DRAFT").length +
    state.employees.filter((e) => e.status === "DRAFT").length;

  if (draftCount > 0) {
    issues.push({
      severity: "warning",
      code: "UNPUBLISHED_DRAFTS",
      message: `${draftCount} record${draftCount === 1 ? " is" : "s are"} currently in DRAFT status and hidden from stakeholder statements until published.`,
    });
  }

  return issues;
}

/**
 * Computes exact vesting math for a single employee grant as of `now`.
 */
export function computeEmployeeVesting(grant: EmployeeGrant, now = new Date()) {
  const effectiveNow =
    grant.vestingEndDate && !Number.isNaN(new Date(`${grant.vestingEndDate}T00:00:00Z`).getTime())
      ? new Date(
          Math.min(
            now.getTime(),
            new Date(`${grant.vestingEndDate}T00:00:00Z`).getTime()
          )
        )
      : now;

  const totalMonths = Math.max(1, grant.vestingMonths || 48);
  const cliffMonths = Math.max(0, Math.min(grant.cliffMonths || 0, totalMonths));
  const elapsedMonths = monthsBetween(grant.vestingStartDate, effectiveNow);

  let vestedShares = 0;
  if (elapsedMonths >= totalMonths) {
    vestedShares = grant.shares;
  } else if (elapsedMonths >= cliffMonths) {
    vestedShares = Math.floor((grant.shares * elapsedMonths) / totalMonths);
  }

  const unvestedShares = Math.max(0, grant.shares - vestedShares);
  const exercisedShares = Math.min(grant.exercisedShares || 0, vestedShares);
  const vestedUnexercisedShares = Math.max(0, vestedShares - exercisedShares);
  const percentVested =
    grant.shares > 0 ? (vestedShares / grant.shares) * 100 : 0;

  const cliffDate = toIsoDate(addMonths(grant.vestingStartDate, cliffMonths));
  const fullyVestedDate = toIsoDate(addMonths(grant.vestingStartDate, totalMonths));

  // Next vesting event
  let nextVestDate: string | null = null;
  let nextVestShares = 0;
  const isTerminated = Boolean(
    grant.vestingEndDate &&
      new Date(`${grant.vestingEndDate}T00:00:00Z`).getTime() <= now.getTime()
  );

  if (!isTerminated && vestedShares < grant.shares) {
    const nextMonth = elapsedMonths < cliffMonths ? cliffMonths : elapsedMonths + 1;
    nextVestDate = toIsoDate(addMonths(grant.vestingStartDate, nextMonth));
    const cumulativeAtNext =
      nextMonth >= totalMonths
        ? grant.shares
        : Math.floor((grant.shares * nextMonth) / totalMonths);
    nextVestShares = Math.max(0, cumulativeAtNext - vestedShares);
  }

  // Build crisp milestone timeline (Start, Cliff, Year 2, Year 3, Full Vest)
  const milestoneMonths = new Set<number>([0, cliffMonths, totalMonths]);
  for (let m = 12; m < totalMonths; m += 12) {
    if (m > cliffMonths) milestoneMonths.add(m);
  }
  const sortedMonths = Array.from(milestoneMonths).sort((a, b) => a - b);

  const timeline: VestingMilestone[] = sortedMonths.map((m) => {
    const cum =
      m === 0
        ? 0
        : m < cliffMonths
        ? 0
        : m >= totalMonths
        ? grant.shares
        : Math.floor((grant.shares * m) / totalMonths);
    const label =
      m === 0
        ? "Grant Start"
        : m === cliffMonths && cliffMonths > 0
        ? `Cliff (${cliffMonths}m)`
        : m === totalMonths
        ? `Fully Vested (${totalMonths}m)`
        : `Month ${m}`;

    return {
      date: toIsoDate(addMonths(grant.vestingStartDate, m)),
      label,
      cumulativeVested: cum,
      percentVested: grant.shares > 0 ? (cum / grant.shares) * 100 : 0,
      isReached: elapsedMonths >= m,
    };
  });

  return {
    vestedShares,
    unvestedShares,
    exercisedShares,
    vestedUnexercisedShares,
    percentVested,
    nextVestDate,
    nextVestShares,
    cliffDate,
    fullyVestedDate,
    timeline,
  };
}

function buildWaterfallContext(state: EquityLedgerState, publishedOnly: boolean) {
  const summary = computeCapTableSummary(state, publishedOnly);
  const investors = publishedOnly
    ? state.investors.filter((i) => i.status === "PUBLISHED")
    : state.investors;

  let preferredOverhang = 0;
  let preferredShares = 0;
  let participatingPrefOverhang = 0;

  for (const inv of investors) {
    const cls = state.setup.shareClasses.find((c) => c.id === inv.shareClassId);
    if (cls?.type === "PREFERRED" || inv.liquidationPrefMultiple > 0) {
      const pref = inv.amountInvested * Math.max(0, inv.liquidationPrefMultiple || 1);
      preferredOverhang += pref;
      preferredShares += inv.shares;
      if (inv.participating) {
        participatingPrefOverhang += pref;
      }
    }
  }

  return {
    totalFullyDilutedShares: summary.totalFullyDilutedShares,
    preferredOverhang,
    preferredShares,
    participatingPrefOverhang,
  };
}

/**
 * Builds an isolated Employee Statement view (zero peer data leaked).
 */
export function buildEmployeeStatement(
  state: EquityLedgerState,
  grant: EmployeeGrant,
  isPreview: boolean,
  now = new Date()
): EmployeeStatementView {
  const publishedOnly = !isPreview;
  const summary = computeCapTableSummary(state, publishedOnly);
  const vesting = computeEmployeeVesting(grant, now);
  const pps = state.setup.currentPricePerShare || 0;

  const ownershipPercent =
    summary.totalFullyDilutedShares > 0
      ? (grant.shares / summary.totalFullyDilutedShares) * 100
      : 0;
  const currentGrossValue = grant.shares * pps;
  const vestedGrossValue = vesting.vestedShares * pps;
  const costToExerciseAll =
    Math.max(0, grant.shares - vesting.exercisedShares) * (grant.strikePrice || 0);
  const costToExerciseVested =
    vesting.vestedUnexercisedShares * (grant.strikePrice || 0);
  const netVestedValue = Math.max(0, vestedGrossValue - costToExerciseVested);

  return {
    kind: "employee",
    companyName: state.setup.companyName,
    currency: state.setup.currency,
    asOfDate: toIsoDate(now),
    allowScenarioSimulator: state.setup.allowScenarioSimulator,
    isPreview,
    grant,
    ownershipPercent,
    totalFullyDilutedShares: summary.totalFullyDilutedShares,
    currentPricePerShare: pps,
    ...vesting,
    currentGrossValue,
    vestedGrossValue,
    costToExerciseAll,
    costToExerciseVested,
    netVestedValue,
    waterfallContext: buildWaterfallContext(state, publishedOnly),
  };
}

/**
 * Builds an isolated Investor Statement view with round-by-round dilution history.
 */
export function buildInvestorStatement(
  state: EquityLedgerState,
  investor: InvestorRecord,
  isPreview: boolean,
  now = new Date()
): InvestorStatementView {
  const publishedOnly = !isPreview;
  const summary = computeCapTableSummary(state, publishedOnly);
  const pps = state.setup.currentPricePerShare || 0;

  const rounds = (
    publishedOnly
      ? state.rounds.filter((r) => r.status === "PUBLISHED")
      : state.rounds
  )
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const ownRound = state.rounds.find((r) => r.id === investor.roundId);
  const shareClass = state.setup.shareClasses.find(
    (c) => c.id === investor.shareClassId
  );

  // Build dilution history starting from the investor's entry round onward
  const baseShares =
    Math.max(0, state.setup.founderCommonShares || 0) +
    Math.max(0, state.setup.optionPoolShares || 0);

  let runningShares = baseShares;
  let investorEntered = false;
  const dilutionHistory: RoundDilutionPoint[] = [];

  for (const r of rounds) {
    runningShares += Math.max(0, r.newSharesIssued || 0);
    if (r.id === investor.roundId || r.date >= investor.date) {
      investorEntered = true;
    }
    if (investorEntered && runningShares > 0) {
      dilutionHistory.push({
        roundId: r.id,
        roundName: r.name,
        date: r.date,
        totalSharesAfter: runningShares,
        stakePercent: (investor.shares / runningShares) * 100,
        impliedValue: investor.shares * (r.pricePerShare || pps),
      });
    }
  }

  const ownershipPercent =
    summary.totalFullyDilutedShares > 0
      ? (investor.shares / summary.totalFullyDilutedShares) * 100
      : 0;
  const currentValue = investor.shares * pps;
  const moic =
    investor.amountInvested > 0 ? currentValue / investor.amountInvested : 0;
  const unrealizedGain = currentValue - investor.amountInvested;

  return {
    kind: "investor",
    companyName: state.setup.companyName,
    currency: state.setup.currency,
    asOfDate: toIsoDate(now),
    allowScenarioSimulator: state.setup.allowScenarioSimulator,
    isPreview,
    investor,
    roundName: ownRound?.name || "Direct Investment",
    shareClassName: shareClass?.name || "Preferred",
    ownershipPercent,
    totalFullyDilutedShares: summary.totalFullyDilutedShares,
    currentPricePerShare: pps,
    currentValue,
    moic,
    unrealizedGain,
    dilutionHistory,
    waterfallContext: buildWaterfallContext(state, publishedOnly),
  };
}

/**
 * Hypothetical Exit Scenario Estimator accounting for Preferred Liquidation Overhang.
 */
export function simulateHypotheticalExit(params: {
  exitValuation: number;
  kind: "employee" | "investor";
  shares: number;
  strikePrice?: number;
  exercisedShares?: number;
  amountInvested?: number;
  liquidationPrefMultiple?: number;
  participating?: boolean;
  waterfallContext: {
    totalFullyDilutedShares: number;
    preferredOverhang: number;
    preferredShares: number;
    participatingPrefOverhang: number;
  };
}) {
  const { exitValuation, kind, shares, waterfallContext } = params;
  const totalShares = Math.max(1, waterfallContext.totalFullyDilutedShares);
  const proRataShare = shares / totalShares;

  if (kind === "investor") {
    const invested = params.amountInvested || 0;
    const pref = invested * Math.max(0, params.liquidationPrefMultiple || 1);
    const proRataPayout = exitValuation * proRataShare;

    let grossPayout = proRataPayout;
    if (pref > 0) {
      if (params.participating) {
        const prefPortion = Math.min(exitValuation, waterfallContext.preferredOverhang);
        const prefShare =
          waterfallContext.preferredOverhang > 0
            ? (pref / waterfallContext.preferredOverhang) * prefPortion
            : 0;
        const remainder = Math.max(0, exitValuation - waterfallContext.preferredOverhang);
        grossPayout = prefShare + remainder * proRataShare;
      } else {
        // Non-participating: investor chooses higher of liquidation preference or converting to common
        const prefPortion = Math.min(exitValuation, waterfallContext.preferredOverhang);
        const prefPayout =
          waterfallContext.preferredOverhang > 0
            ? (pref / waterfallContext.preferredOverhang) * prefPortion
            : 0;
        grossPayout = Math.max(prefPayout, proRataPayout);
      }
    }

    const moic = invested > 0 ? grossPayout / invested : 0;
    return {
      grossPayout,
      netPayout: grossPayout,
      moic,
      impliedPricePerShare: exitValuation / totalShares,
    };
  }

  // Employee (Common / Options): preferred overhang is paid first if preferred chooses preference over conversion
  const commonShares = Math.max(1, totalShares - waterfallContext.preferredShares);
  const prefProRata =
    (waterfallContext.preferredShares / totalShares) * exitValuation;

  let commonPoolProceeds = 0;
  if (waterfallContext.preferredOverhang > 0 && prefProRata < waterfallContext.preferredOverhang) {
    // Preferred takes liquidation preference; common shares split remainder
    commonPoolProceeds = Math.max(0, exitValuation - waterfallContext.preferredOverhang);
    const employeeCommonShare = shares / commonShares;
    const grossPayout = commonPoolProceeds * employeeCommonShare;
    const exerciseCost =
      Math.max(0, shares - (params.exercisedShares || 0)) * (params.strikePrice || 0);
    return {
      grossPayout,
      netPayout: Math.max(0, grossPayout - exerciseCost),
      moic: 0,
      impliedPricePerShare: commonPoolProceeds / commonShares,
    };
  } else {
    // Non-participating preferred converts to common; participating preferred still takes overhang first
    const remainingAfterParticipating = Math.max(
      0,
      exitValuation - waterfallContext.participatingPrefOverhang
    );
    const grossPayout = remainingAfterParticipating * proRataShare;
    const exerciseCost =
      Math.max(0, shares - (params.exercisedShares || 0)) * (params.strikePrice || 0);
    return {
      grossPayout,
      netPayout: Math.max(0, grossPayout - exerciseCost),
      moic: 0,
      impliedPricePerShare: remainingAfterParticipating / totalShares,
    };
  }
}
