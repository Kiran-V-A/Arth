/**
 * Pure integer-paise money utilities.
 * Rule: All internal math uses integer paise (1 INR = 100 paise).
 * Convert to formatted INR string only at the UI edge.
 */

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return paise / 100;
}

/**
 * Formats integer paise using Indian numbering system (en-IN grouping, e.g. 1,23,456).
 * By default hides trailing .00 for clean, bold rupee typography.
 */
export function formatINR(
  paise: number,
  options: { showPaise?: boolean; showSign?: boolean } = {},
): string {
  const safePaise = Number.isFinite(paise) ? Math.trunc(paise) : 0;
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);

  const wholeRupees = Math.floor(absPaise / 100);
  const remPaise = absPaise % 100;

  const grouped = formatIndianInteger(wholeRupees);
  const shouldShowDecimals = options.showPaise || remPaise !== 0;
  const decimalPart = shouldShowDecimals ? `.${String(remPaise).padStart(2, '0')}` : '';

  const sign = isNegative ? '-' : options.showSign && safePaise > 0 ? '+' : '';
  return `${sign}₹${grouped}${decimalPart}`;
}

/**
 * Deterministic en-IN integer grouping that does not depend on Hermes Intl locale availability.
 * Examples: 950 -> "950", 3800 -> "3,800", 125000 -> "1,25,000", 12345678 -> "1,23,45,678"
 */
export function formatIndianInteger(value: number): string {
  const str = String(Math.max(0, Math.trunc(value)));
  if (str.length <= 3) return str;
  const lastThree = str.slice(-3);
  const remaining = str.slice(0, -3);
  const groupedRemaining = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedRemaining},${lastThree}`;
}

/**
 * Parses a user-entered rupee string (e.g. "1,250.50", "₹ 850", "120") into integer paise.
 * Returns null if invalid or negative.
 */
export function parseRupeeInputToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [rupeeStr, paiseStr = ''] = cleaned.split('.');
  const rupees = Number.parseInt(rupeeStr, 10);
  if (!Number.isSafeInteger(rupees)) return null;
  const paise = paiseStr ? Number.parseInt(paiseStr.padEnd(2, '0'), 10) : 0;
  return rupees * 100 + paise;
}
