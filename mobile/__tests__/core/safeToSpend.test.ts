import { calculateSafeToSpend } from '@/src/core/safeToSpend';
import { CoreBill } from '@/src/core/types';

describe('calculateSafeToSpend', () => {
  const todayIso = '2026-12-01';

  it('computes exact S_today in Green status for Ramesh scenario', () => {
    const bills: CoreBill[] = [
      {
        id: 'b1',
        title: 'Room Rent',
        amountPaise: 550_000, // Rs 5,500
        dueDate: '2026-12-08', // 7 days away
        recurrence: 'monthly',
        reservedPaise: 200_000,
        status: 'unpaid',
      },
      {
        id: 'b2',
        title: 'Bike EMI',
        amountPaise: 380_000, // Rs 3,800
        dueDate: '2026-12-25', // 24 days away (outside 14d window)
        recurrence: 'monthly',
        reservedPaise: 50_000, // Rs 500 already ring-fenced
        status: 'unpaid',
      },
    ];

    const result = calculateSafeToSpend({
      wallets: { cashPaise: 400_000, digitalPaise: 900_000 }, // Rs 13,000 total
      bills,
      emergencyGoalPaise: 200_000, // Rs 2,000
      lookaheadDays: 14,
      todayIso,
    });

    // B_liquid = 13,000; billsInWindow = 5,500; ringFencedOutside = 500; emergency = 2,000
    // Available = 13,000 - 6,000 - 2,000 = 5,000 -> floor(500,000 / 14) = 35,714 paise (Rs 357.14)
    expect(result.liquidBalancePaise).toBe(1_300_000);
    expect(result.totalBillsInWindowPaise).toBe(550_000);
    expect(result.ringFencedOutsideWindowPaise).toBe(50_000);
    expect(result.safeToSpendPaise).toBe(35_714);
    expect(result.status).toBe('green');
    expect(result.billDeficitPaise).toBe(0);
    expect(result.nextBillDue?.title).toBe('Room Rent');
    expect(result.nextBillDue?.daysUntilDue).toBe(7);
  });

  it('returns Amber when Safe-to-Spend is positive but tight (< Rs 300/day)', () => {
    const result = calculateSafeToSpend({
      wallets: { cashPaise: 300_000, digitalPaise: 500_000 }, // Rs 8,000
      bills: [
        {
          id: 'b1',
          title: 'Rent',
          amountPaise: 550_000,
          dueDate: '2026-12-10',
          recurrence: 'monthly',
          reservedPaise: 0,
          status: 'unpaid',
        },
      ],
      emergencyGoalPaise: 50_000, // Rs 500
      lookaheadDays: 14,
      todayIso,
    });

    // Available = 200,000 / 14 = 14,285 paise (~Rs 142.85) -> amber
    expect(result.safeToSpendPaise).toBe(14_285);
    expect(result.status).toBe('amber');
  });

  it('returns Red and 0 Safe-to-Spend when liquid balance is below upcoming bills (deficit)', () => {
    const result = calculateSafeToSpend({
      wallets: { cashPaise: 100_000, digitalPaise: 200_000 }, // Rs 3,000
      bills: [
        {
          id: 'b1',
          title: 'Room Rent',
          amountPaise: 550_000, // Rs 5,500
          dueDate: '2026-12-05',
          recurrence: 'monthly',
          reservedPaise: 0,
          status: 'unpaid',
        },
      ],
      emergencyGoalPaise: 100_000,
      lookaheadDays: 14,
      todayIso,
    });

    expect(result.safeToSpendPaise).toBe(0);
    expect(result.status).toBe('red');
    expect(result.billDeficitPaise).toBe(250_000);
  });

  it('guards against division by zero, negative inputs, and ignores paid bills', () => {
    const result = calculateSafeToSpend({
      wallets: { cashPaise: -10_000, digitalPaise: 50_000 }, // net Rs 400
      bills: [
        {
          id: 'b1',
          title: 'Paid Bill',
          amountPaise: 500_000,
          dueDate: '2026-12-02',
          recurrence: 'monthly',
          reservedPaise: 500_000,
          status: 'paid',
        },
      ],
      emergencyGoalPaise: -5_000,
      lookaheadDays: 0, // guarded to 1
      daysUntilNextPayout: 0,
      todayIso,
    });

    expect(result.horizonDays).toBe(1);
    expect(result.totalBillsInWindowPaise).toBe(0);
    expect(result.safeToSpendPaise).toBe(40_000);
    expect(result.status).toBe('green');
  });

  it('uses daysUntilNextPayout when shorter than lookaheadDays', () => {
    const result = calculateSafeToSpend({
      wallets: { cashPaise: 210_000, digitalPaise: 0 }, // Rs 2,100
      bills: [],
      emergencyGoalPaise: 0,
      lookaheadDays: 14,
      daysUntilNextPayout: 7,
      todayIso,
    });

    expect(result.horizonDays).toBe(7);
    expect(result.safeToSpendPaise).toBe(30_000);
  });
});
