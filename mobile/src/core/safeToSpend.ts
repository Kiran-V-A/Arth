import { CORE_CONFIG } from './config';
import { CoreBill, SafeToSpendInput, SafeToSpendResult, SafeToSpendStatus } from './types';

const MS_PER_DAY = 86_400_000;

export function getTodayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, (fm || 1) - 1, fd || 1);
  const toUtc = Date.UTC(ty, (tm || 1) - 1, td || 1);
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/**
 * Computes Safe-to-Spend today:
 *   S_today = max(0, floor((B_liquid - SUM(E_fixed_i) - R_emergency) / D_horizon))
 *
 * All money values are integer paise.
 * - B_liquid = cashPaise + digitalPaise
 * - E_fixed_i = unpaid bills due within lookaheadDays (including overdue unpaid bills)
 *   plus any reservedPaise already ring-fenced for unpaid bills beyond the window.
 * - D_horizon = max(1, min(lookaheadDays, daysUntilNextPayout)) when payout horizon provided,
 *   otherwise max(1, lookaheadDays).
 */
export function calculateSafeToSpend(input: SafeToSpendInput): SafeToSpendResult {
  const todayIso = input.todayIso ?? getTodayIso();
  const liquidBalancePaise = Math.trunc(
    (input.wallets.cashPaise || 0) + (input.wallets.digitalPaise || 0),
  );
  const emergencyGoalPaise = Math.max(0, Math.trunc(input.emergencyGoalPaise || 0));
  const rawLookahead =
    typeof input.lookaheadDays === 'number' && Number.isFinite(input.lookaheadDays)
      ? Math.trunc(input.lookaheadDays)
      : CORE_CONFIG.DEFAULT_LOOKAHEAD_DAYS;
  const lookaheadDays = Math.max(1, rawLookahead);

  const horizonDays =
    typeof input.daysUntilNextPayout === 'number' && input.daysUntilNextPayout > 0
      ? Math.max(1, Math.min(lookaheadDays, Math.trunc(input.daysUntilNextPayout)))
      : lookaheadDays;

  let totalBillsInWindowPaise = 0;
  let ringFencedOutsideWindowPaise = 0;
  let nearestBill: {
    bill: CoreBill;
    daysUntilDue: number;
    remainingPaise: number;
  } | null = null;

  for (const bill of input.bills) {
    if (bill.status === 'paid') continue;
    const amountPaise = Math.max(0, Math.trunc(bill.amountPaise));
    const reservedPaise = Math.max(0, Math.min(amountPaise, Math.trunc(bill.reservedPaise)));
    const remainingPaise = Math.max(0, amountPaise - reservedPaise);
    const daysUntilDue = diffDaysIso(todayIso, bill.dueDate);

    if (daysUntilDue <= lookaheadDays) {
      // Full unpaid bill obligation is committed within the window
      totalBillsInWindowPaise += amountPaise;
    } else if (reservedPaise > 0) {
      // Ring-fenced money for a later bill is locked out of free liquidity
      ringFencedOutsideWindowPaise += reservedPaise;
    }

    if (remainingPaise > 0) {
      if (
        !nearestBill ||
        daysUntilDue < nearestBill.daysUntilDue ||
        (daysUntilDue === nearestBill.daysUntilDue && remainingPaise > nearestBill.remainingPaise)
      ) {
        nearestBill = { bill, daysUntilDue, remainingPaise };
      }
    }
  }

  const totalCommittedBillsPaise = totalBillsInWindowPaise + ringFencedOutsideWindowPaise;
  const billDeficitPaise = Math.max(0, totalCommittedBillsPaise - liquidBalancePaise);
  const availableAfterBillsAndReserve =
    liquidBalancePaise - totalCommittedBillsPaise - emergencyGoalPaise;

  const safeToSpendPaise =
    availableAfterBillsAndReserve > 0
      ? Math.floor(availableAfterBillsAndReserve / horizonDays)
      : 0;

  let status: SafeToSpendStatus;
  if (liquidBalancePaise < totalBillsInWindowPaise || safeToSpendPaise === 0) {
    status = 'red';
  } else if (
    safeToSpendPaise < CORE_CONFIG.AMBER_DAILY_THRESHOLD_PAISE ||
    liquidBalancePaise - totalCommittedBillsPaise < emergencyGoalPaise
  ) {
    status = 'amber';
  } else {
    status = 'green';
  }

  const nextBillDue = nearestBill
    ? {
        id: nearestBill.bill.id,
        title: nearestBill.bill.title,
        daysUntilDue: nearestBill.daysUntilDue,
        remainingPaise: nearestBill.remainingPaise,
        dailySavePaise: Math.ceil(
          nearestBill.remainingPaise / Math.max(1, nearestBill.daysUntilDue),
        ),
      }
    : null;

  const dailyReserveNeededPaise = nextBillDue ? nextBillDue.dailySavePaise : 0;

  return {
    safeToSpendPaise,
    liquidBalancePaise,
    totalBillsInWindowPaise,
    ringFencedOutsideWindowPaise,
    totalCommittedBillsPaise,
    emergencyGoalPaise,
    horizonDays,
    status,
    billDeficitPaise,
    dailyReserveNeededPaise,
    nextBillDue,
  };
}
