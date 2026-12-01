import { CORE_CONFIG } from './config';
import { rupeesToPaise } from './money';
import { CategoryId, ParsedVoiceIntent, PaymentMode, TransactionType } from './types';

/**
 * Kannada & Kanglish number word dictionaries.
 * Supports spoken Kannada transliteration (Kanglish), Kannada Unicode script, and English words.
 */
const UNITS: Record<string, number> = {
  // Kanglish
  ondu: 1,
  ondhu: 1,
  eradu: 2,
  yeradu: 2,
  mooru: 3,
  muru: 3,
  nalku: 4,
  naalku: 4,
  aidu: 5,
  aydu: 5,
  aaru: 6,
  aru: 6,
  elu: 7,
  yelu: 7,
  entu: 8,
  yentu: 8,
  ombattu: 9,
  ombathu: 9,
  // Teens & tens
  hattu: 10,
  hathu: 10,
  hannondu: 11,
  hanneradu: 12,
  hadimooru: 13,
  hadinalku: 14,
  hadinaidu: 15,
  hadinaaru: 16,
  hadinelu: 17,
  hadinentu: 18,
  hattombattu: 19,
  ippathu: 20,
  ippattu: 20,
  muvvathu: 30,
  muvathu: 30,
  nalvathu: 40,
  nalavathu: 40,
  aivathu: 50,
  aivattu: 50,
  arvathu: 60,
  aravathu: 60,
  eppathu: 70,
  epattu: 70,
  embathu: 80,
  embattu: 80,
  tombathu: 90,
  tombattu: 90,
  // Kannada Unicode script
  ಒಂದು: 1,
  ಎರಡು: 2,
  ಮೂರು: 3,
  ನಾಲ್ಕು: 4,
  ಐದು: 5,
  ಆರು: 6,
  ಏಳು: 7,
  ಎಂಟು: 8,
  ಒಂಬತ್ತು: 9,
  ಹತ್ತು: 10,
  ಇಪ್ಪತ್ತು: 20,
  ಮೂವತ್ತು: 30,
  ನಲವತ್ತು: 40,
  ಐವತ್ತು: 50,
  ಅರವತ್ತು: 60,
  ಎಪ್ಪತ್ತು: 70,
  ಎಂಬತ್ತು: 80,
  ತೊಂಬತ್ತು: 90,
  // English words
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const MULTIPLIERS: Record<string, number> = {
  nooru: 100,
  nuru: 100,
  noora: 100,
  ನೂರು: 100,
  hundred: 100,
  saavira: 1000,
  savira: 1000,
  ಸಾವಿರ: 1000,
  thousand: 1000,
};

// Map Kannada Unicode digits (೦-೯) to ASCII digits (0-9)
function normalizeKannadaDigits(text: string): string {
  return text.replace(/[\u0CE6-\u0CEF]/g, (ch) => String(ch.charCodeAt(0) - 0x0ce6));
}

/**
 * Extracts a numeric rupee amount from digits or Kannada/Kanglish/English number words.
 * Examples:
 * - "nooru ippathu" -> 120
 * - "eradu nooru aivathu" -> 250
 * - "ondu saavira aidu nooru" -> 1500
 * - "Swiggy payout 950 bandide" -> 950
 */
export function extractAmountFromSpeech(transcript: string): number | null {
  const normalized = normalizeKannadaDigits(transcript).toLowerCase();

  // 1. Direct numeric digits (e.g., 950, 1,200, 120.50)
  const digitMatch = normalized.match(/(?:₹|rs\.?\s*)?(\d[\d,]*(?:\.\d{1,2})?)/);
  if (digitMatch) {
    const num = Number.parseFloat(digitMatch[1].replace(/,/g, ''));
    if (Number.isFinite(num) && num > 0) return num;
  }

  // 2. Spoken number words (Kannada / Kanglish / English)
  const tokens = normalized
    .replace(/[.,!?;:₹]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let total = 0;
  let current = 0;
  let foundAny = false;

  for (const token of tokens) {
    if (token in UNITS) {
      current += UNITS[token];
      foundAny = true;
    } else if (token in MULTIPLIERS) {
      const mult = MULTIPLIERS[token];
      if (mult === 1000) {
        total += (current || 1) * 1000;
        current = 0;
      } else {
        // 100
        current = (current || 1) * 100;
      }
      foundAny = true;
    }
  }

  const finalVal = total + current;
  return foundAny && finalVal > 0 ? finalVal : null;
}

const INCOME_KEYWORDS = [
  'payout',
  'earning',
  'earnings',
  'bandide',
  'banditu',
  'bandidhe',
  'income',
  'earned',
  'received',
  'sampadane',
  'ಸಂಪಾದನೆ',
  'ಬಂದಿದೆ',
  'tip',
  'tips',
  'salary',
  'bata',
  'collection',
  'sale',
  'sales',
  'marata',
];

const EXPENSE_KEYWORDS = [
  'kharchu',
  'karchu',
  'spent',
  'paid',
  'expense',
  'petrol',
  'diesel',
  'fuel',
  'rent',
  'badege',
  'badige',
  'emi',
  'food',
  'oota',
  'tiffin',
  'tea',
  'coffee',
  'chai',
  'stock',
  'hoovu',
  'flower',
  'flowers',
  'medical',
  'hospital',
  'medicine',
  'repair',
  'puncture',
  'current',
  'electricity',
  'bill',
  'recharge',
  'ಖರ್ಚು',
  'ಕೊಟ್ಟೆ',
];

const UPI_KEYWORDS = [
  'upi',
  'gpay',
  'google pay',
  'phonepe',
  'paytm',
  'online',
  'bank',
  'swiggy',
  'zomato',
  'uber',
  'ola',
  'rapido',
  'dunzo',
  'blinkit',
  'zepto',
  'payout',
];

const CASH_KEYWORDS = ['cash', 'nagadu', 'ನಗದು', 'hand'];

function detectCategory(lower: string, type: TransactionType): { category: CategoryId; matched: boolean } {
  if (type === 'income') {
    if (/(swiggy|zomato|uber|ola|rapido|zepto|blinkit|dunzo|delivery|payout)/.test(lower)) {
      return { category: 'delivery_payout', matched: true };
    }
    if (/(tip|tips|baksheesh)/.test(lower)) {
      return { category: 'tips', matched: true };
    }
    if (/(earning|earnings|sampadane|ಸಂಪಾದನೆ|bandide|collection|sale|marata|ivattina)/.test(lower)) {
      return { category: 'daily_earning', matched: true };
    }
    return { category: 'other_income', matched: false };
  }

  // Expense categories
  if (/(petrol|diesel|fuel|cng|ಪೆಟ್ರೋಲ್)/.test(lower)) return { category: 'fuel', matched: true };
  if (/(food|oota|tiffin|lunch|dinner|breakfast|tea|coffee|chai|hotel|ಊಟ)/.test(lower)) {
    return { category: 'food', matched: true };
  }
  if (/(stock|hoovu|flower|flowers|market|mandi|ಹೂವು)/.test(lower)) {
    return { category: 'stock', matched: true };
  }
  if (/(rent|badege|badige|mane|room|ಬಾಡಿಗೆ)/.test(lower)) return { category: 'rent', matched: true };
  if (/(emi|loan|installment|bike emi|finance)/.test(lower)) return { category: 'emi', matched: true };
  if (/(electricity|current|water|gas|cylinder|recharge|mobile|wifi|bill)/.test(lower)) {
    return { category: 'utilities', matched: true };
  }
  if (/(medical|medicine|doctor|hospital|tablet|pharmacy)/.test(lower)) {
    return { category: 'medical', matched: true };
  }
  if (/(repair|puncture|service|tyre|garage|maintenance)/.test(lower)) {
    return { category: 'maintenance', matched: true };
  }
  if (/(family|home|school|fees|kids|parents)/.test(lower)) {
    return { category: 'family', matched: true };
  }
  return { category: 'other_expense', matched: false };
}

/**
 * Pure offline/mock Kanglish + Kannada + English voice intent parser.
 */
export function parseVoiceTranscriptMock(transcript: string): ParsedVoiceIntent {
  const cleaned = transcript.trim();
  const lower = normalizeKannadaDigits(cleaned).toLowerCase();

  const amountRupees = extractAmountFromSpeech(cleaned);
  const amountPaise = amountRupees !== null ? rupeesToPaise(amountRupees) : null;

  const hasIncome = INCOME_KEYWORDS.some((kw) => lower.includes(kw));
  const hasExpense = EXPENSE_KEYWORDS.some((kw) => lower.includes(kw));

  let type: TransactionType = 'expense';
  let typeCertain = false;
  if (hasIncome && !hasExpense) {
    type = 'income';
    typeCertain = true;
  } else if (hasExpense && !hasIncome) {
    type = 'expense';
    typeCertain = true;
  } else if (hasIncome && hasExpense) {
    // Prefer income if payout/earning is explicit
    type = /(payout|earning|earnings|bandide)/.test(lower) ? 'income' : 'expense';
    typeCertain = true;
  }

  const { category, matched: categoryMatched } = detectCategory(lower, type);

  let paymentMode: PaymentMode = 'cash';
  if (CASH_KEYWORDS.some((kw) => lower.includes(kw))) {
    paymentMode = 'cash';
  } else if (UPI_KEYWORDS.some((kw) => lower.includes(kw))) {
    paymentMode = 'upi';
  }

  // Compute deterministic confidence score
  let confidence = 0.25;
  if (amountPaise !== null && amountPaise > 0) confidence += 0.35;
  if (typeCertain) confidence += 0.2;
  if (categoryMatched) confidence += 0.15;
  confidence = Number(Math.min(0.98, confidence).toFixed(2));

  return {
    transcript: cleaned,
    type,
    amountPaise,
    category,
    paymentMode,
    confidence,
    needsManualReview:
      amountPaise === null || confidence < CORE_CONFIG.VOICE_LOW_CONFIDENCE_THRESHOLD,
  };
}
