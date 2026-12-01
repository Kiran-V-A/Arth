import { forecastIncomeOnDevice } from '@/src/core/forecaster';
import { CoreTransaction } from '@/src/core/types';

function makeIncomeTx(daysAgo: number, amountPaise: number, id: string): CoreTransaction {
  const dt = new Date(Date.UTC(2026, 11, 1 - daysAgo, 12, 0, 0));
  return {
    id,
    type: 'income',
    amountPaise,
    category: 'delivery_payout',
    paymentMode: 'upi',
    source: 'manual',
    occurredAt: dt.toISOString(),
  };
}

describe('forecastIncomeOnDevice', () => {
  it('returns insufficient_data when fewer than 7 distinct days of income exist', () => {
    const txs = [
      makeIncomeTx(1, 80_000, 't1'),
      makeIncomeTx(2, 90_000, 't2'),
      makeIncomeTx(3, 75_000, 't3'),
      makeIncomeTx(3, 15_000, 't4'), // same day
    ];
    const result = forecastIncomeOnDevice(txs, { todayIso: '2026-12-01' });
    expect(result.status).toBe('insufficient_data');
    expect(result.daysOfData).toBe(3);
    expect(result.daily).toHaveLength(0);
  });

  it('produces 7-day min/expected/max forecast with medium confidence for 14 days of data', () => {
    const txs: CoreTransaction[] = [];
    for (let i = 1; i <= 14; i++) {
      // Weekend days earn more
      const amount = i % 7 === 0 || i % 7 === 6 ? 120_000 : 80_000;
      txs.push(makeIncomeTx(i, amount, `t${i}`));
    }
    const result = forecastIncomeOnDevice(txs, { todayIso: '2026-12-01', horizonDays: 7 });
    expect(result.status).toBe('ok');
    expect(result.daysOfData).toBe(14);
    expect(result.confidence).toBe('medium');
    expect(result.source).toBe('on_device_dow');
    expect(result.daily).toHaveLength(7);
    expect(result.totalMinPaise).toBeLessThanOrEqual(result.totalExpectedPaise);
    expect(result.totalExpectedPaise).toBeLessThanOrEqual(result.totalMaxPaise);
  });

  it('ignores expenses and soft-deleted transactions', () => {
    const txs: CoreTransaction[] = [];
    for (let i = 1; i <= 21; i++) {
      txs.push(makeIncomeTx(i, 90_000, `t${i}`));
    }
    txs.push({
      ...makeIncomeTx(1, 500_000, 'deleted-tx'),
      deletedAt: '2026-12-01T00:00:00Z',
    });
    txs.push({
      ...makeIncomeTx(1, 200_000, 'expense-tx'),
      type: 'expense',
    });

    const result = forecastIncomeOnDevice(txs, { todayIso: '2026-12-01' });
    expect(result.status).toBe('ok');
    expect(result.confidence).toBe('high');
    expect(result.totalExpectedPaise).toBe(630_000); // 7 * 90,000
  });
});
