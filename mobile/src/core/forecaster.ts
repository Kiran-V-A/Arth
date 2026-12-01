import { CORE_CONFIG } from './config';
import { getTodayIso } from './safeToSpend';
import { CoreTransaction, DailyForecastPoint, ForecastConfidence, ForecastResult } from './types';

function addDaysUtc(baseIso: string, offset: number): { dateIso: string; dayOfWeek: number } {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + offset));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return {
    dateIso: `${yy}-${mm}-${dd}`,
    dayOfWeek: dt.getUTCDay(),
  };
}

/**
 * On-device income forecaster using day-of-week historical averages.
 * - Under 7 distinct days of income data -> status: 'insufficient_data'
 * - 7+ days -> 7-day Min / Expected / Max + confidence indicator
 */
export function forecastIncomeOnDevice(
  transactions: CoreTransaction[],
  options: { horizonDays?: number; todayIso?: string } = {},
): ForecastResult {
  const horizonDays = Math.max(1, Math.min(14, Math.trunc(options.horizonDays ?? 7)));
  const todayIso = options.todayIso ?? getTodayIso();

  // Aggregate daily income totals (excluding deleted and expenses)
  const dailyTotals = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.deletedAt) continue;
    if (tx.type !== 'income') continue;
    if (tx.amountPaise <= 0) continue;
    const dateKey = tx.occurredAt.slice(0, 10);
    dailyTotals.set(dateKey, (dailyTotals.get(dateKey) ?? 0) + Math.trunc(tx.amountPaise));
  }

  const daysOfData = dailyTotals.size;
  if (daysOfData < CORE_CONFIG.MIN_FORECAST_HISTORY_DAYS) {
    return {
      status: 'insufficient_data',
      daysOfData,
      totalMinPaise: 0,
      totalExpectedPaise: 0,
      totalMaxPaise: 0,
      confidence: 'low',
      source: 'on_device_dow',
      daily: [],
    };
  }

  // Group daily income totals by day-of-week (0..6)
  const dowBuckets: number[][] = [[], [], [], [], [], [], []];
  const allValues: number[] = [];

  for (const [dateStr, total] of dailyTotals.entries()) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dow = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
    dowBuckets[dow].push(total);
    allValues.push(total);
  }

  const overallAvg = Math.round(allValues.reduce((a, b) => a + b, 0) / allValues.length);
  const overallMin = Math.min(...allValues);
  const overallMax = Math.max(...allValues);

  const daily: DailyForecastPoint[] = [];
  let totalMinPaise = 0;
  let totalExpectedPaise = 0;
  let totalMaxPaise = 0;

  for (let i = 1; i <= horizonDays; i++) {
    const { dateIso, dayOfWeek } = addDaysUtc(todayIso, i);
    const bucket = dowBuckets[dayOfWeek];

    let expectedPaise: number;
    let minPaise: number;
    let maxPaise: number;

    if (bucket.length >= 2) {
      expectedPaise = Math.round(bucket.reduce((a, b) => a + b, 0) / bucket.length);
      minPaise = Math.min(...bucket);
      maxPaise = Math.max(...bucket);
    } else if (bucket.length === 1) {
      // Blend single-day observation with overall average to reduce noise
      expectedPaise = Math.round(bucket[0] * 0.6 + overallAvg * 0.4);
      minPaise = Math.round(Math.min(bucket[0], overallMin) * 0.85);
      maxPaise = Math.round(Math.max(bucket[0], overallMax) * 1.1);
    } else {
      expectedPaise = overallAvg;
      minPaise = Math.round(overallMin * 0.9);
      maxPaise = Math.round(overallMax * 1.1);
    }

    // Ensure min <= expected <= max
    minPaise = Math.min(minPaise, expectedPaise);
    maxPaise = Math.max(maxPaise, expectedPaise);

    totalMinPaise += minPaise;
    totalExpectedPaise += expectedPaise;
    totalMaxPaise += maxPaise;

    daily.push({
      dateIso,
      dayOfWeek,
      minPaise,
      expectedPaise,
      maxPaise,
    });
  }

  let confidence: ForecastConfidence;
  if (daysOfData >= CORE_CONFIG.ML_FORECAST_MIN_DAYS) {
    confidence = 'high';
  } else if (daysOfData >= 14) {
    confidence = 'medium';
  } else {
    confidence = 'low';
  }

  return {
    status: 'ok',
    daysOfData,
    totalMinPaise,
    totalExpectedPaise,
    totalMaxPaise,
    confidence,
    source: 'on_device_dow',
    daily,
  };
}
