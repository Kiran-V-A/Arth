import {
  formatIndianInteger,
  formatINR,
  paiseToRupees,
  parseRupeeInputToPaise,
  rupeesToPaise,
} from '@/src/core/money';

describe('money utilities (integer paise)', () => {
  it('converts rupees to paise safely without floating-point drift', () => {
    expect(rupeesToPaise(120)).toBe(12000);
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
    expect(rupeesToPaise(Number.NaN)).toBe(0);
    expect(paiseToRupees(12550)).toBe(125.5);
  });

  it('formats Indian en-IN digit grouping accurately', () => {
    expect(formatIndianInteger(0)).toBe('0');
    expect(formatIndianInteger(950)).toBe('950');
    expect(formatIndianInteger(3800)).toBe('3,800');
    expect(formatIndianInteger(55000)).toBe('55,000');
    expect(formatIndianInteger(125000)).toBe('1,25,000');
    expect(formatIndianInteger(12345678)).toBe('1,23,45,678');
  });

  it('formats paise to INR string with clean defaults and optional paise/sign', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(95000)).toBe('₹950');
    expect(formatINR(380000)).toBe('₹3,800');
    expect(formatINR(12500050)).toBe('₹1,25,000.50');
    expect(formatINR(95000, { showPaise: true })).toBe('₹950.00');
    expect(formatINR(-45000)).toBe('-₹450');
    expect(formatINR(85000, { showSign: true })).toBe('+₹850');
  });

  it('parses user rupee inputs to integer paise', () => {
    expect(parseRupeeInputToPaise('950')).toBe(95000);
    expect(parseRupeeInputToPaise('₹ 1,250.50')).toBe(125050);
    expect(parseRupeeInputToPaise('120.5')).toBe(12050);
    expect(parseRupeeInputToPaise('')).toBeNull();
    expect(parseRupeeInputToPaise('-100')).toBeNull();
    expect(parseRupeeInputToPaise('abc')).toBeNull();
  });
});
