import { rupeesToPaise } from './money';
import { CategoryId, ParsedSmsTransaction, PaymentMode, TransactionType } from './types';

const IGNORE_PATTERNS = [
  /\botp\b/i,
  /one\s*time\s*password/i,
  /verification\s*code/i,
  /do\s*not\s*share/i,
  /pre-?approved\s*loan/i,
  /apply\s*now/i,
  /offer\s*valid/i,
  /cashback\s*offer/i,
  /minimum\s*due/i,
  /bill\s*is\s*generated/i,
];

const DEBIT_REGEX =
  /\b(debited|deducted|spent|paid|sent|withdrawn|dr\.?|purchase|transferred\s+to)\b/i;
const CREDIT_REGEX =
  /\b(credited|received|deposited|cr\.?|refund|payout\s+received|added\s+to)\b/i;

// Matches Rs. 450.00, Rs 1,250, INR 5500.00, ₹220, "debited by 250.0"
const AMOUNT_REGEX =
  /(?:(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)|(?:debited|credited|paid|sent|received)\s+(?:by|for|of)?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?))/i;

function detectBankOrApp(body: string): string {
  const lower = body.toLowerCase();
  if (lower.includes('hdfc')) return 'HDFC Bank';
  if (lower.includes('sbi') || lower.includes('state bank')) return 'SBI';
  if (lower.includes('icici')) return 'ICICI Bank';
  if (lower.includes('axis')) return 'Axis Bank';
  if (lower.includes('kotak')) return 'Kotak Bank';
  if (lower.includes('canara')) return 'Canara Bank';
  if (lower.includes('karnataka bank')) return 'Karnataka Bank';
  if (lower.includes('phonepe')) return 'PhonePe';
  if (lower.includes('google pay') || lower.includes('gpay')) return 'Google Pay';
  if (lower.includes('paytm')) return 'Paytm';
  if (lower.includes('bhim') || lower.includes('upi')) return 'UPI';
  return 'Bank SMS';
}

function extractMerchant(body: string): string {
  const patterns = [
    /(?:to|at|towards|vpa)\s+([A-Za-z0-9@._&\-\s]{2,32}?)(?:\s+(?:on|via|ref|upi|using|from|avl|bal|\.|,|$))/i,
    /(?:from|by)\s+([A-Za-z0-9@._&\-\s]{2,32}?)(?:\s+(?:on|via|ref|upi|to|in|avl|bal|\.|,|$))/i,
    /info:\s*([A-Za-z0-9@._/\-\s]{2,32}?)(?:\.|\s+avl|$)/i,
  ];
  for (const regex of patterns) {
    const match = body.match(regex);
    if (match?.[1]) {
      const candidate = match[1].trim();
      if (candidate.length >= 2 && !/^(a\/c|acct|account|your|bank|rs|inr)$/i.test(candidate)) {
        return candidate;
      }
    }
  }
  return 'Unknown';
}

function inferCategoryFromSms(body: string, merchant: string, type: TransactionType): CategoryId {
  const combined = `${body} ${merchant}`.toLowerCase();
  if (type === 'income') {
    if (/(swiggy|zomato|uber|ola|rapido|zepto|blinkit|dunzo|porter|shadowfax)/.test(combined)) {
      return 'delivery_payout';
    }
    return 'daily_earning';
  }
  if (/(petrol|hpcl|bpcl|iocl|indian\s*oil|shell|fuel|bunk)/.test(combined)) return 'fuel';
  if (/(hotel|darshini|bakery|restaurant|food|chai|tea|tiffin|kirana|mart|supermarket)/.test(combined)) {
    return 'food';
  }
  if (/(bescom|electricity|airtel|jio|vi\b|bsnl|recharge|gas|water)/.test(combined)) {
    return 'utilities';
  }
  if (/(emi|bajaj|finserv|shriram|muthoot|tvs\s*credit|loan)/.test(combined)) return 'emi';
  if (/(rent|landlord|house|room)/.test(combined)) return 'rent';
  if (/(pharmacy|medplus|apollo|hospital|clinic|medical)/.test(combined)) return 'medical';
  if (/(flower|market|mandi|wholesale|stock)/.test(combined)) return 'stock';
  return 'other_expense';
}

/**
 * Pure on-device Indian bank & UPI SMS parser.
 * Raw SMS text NEVER leaves the device; only user-confirmed structured transactions are saved.
 * Returns null for OTPs, promos, or unparseable messages.
 */
export function parseBankSms(rawBody: string): ParsedSmsTransaction | null {
  const body = rawBody.trim();
  if (!body || body.length < 10) return null;

  if (IGNORE_PATTERNS.some((re) => re.test(body))) {
    return null;
  }

  const isDebit = DEBIT_REGEX.test(body);
  const isCredit = CREDIT_REGEX.test(body);
  if (!isDebit && !isCredit) return null;

  const amountMatch = body.match(AMOUNT_REGEX);
  const rawNum = amountMatch?.[1] ?? amountMatch?.[2];
  if (!rawNum) return null;

  const rupees = Number.parseFloat(rawNum.replace(/,/g, ''));
  if (!Number.isFinite(rupees) || rupees <= 0) return null;

  // If both debit and credit words appear (rare, e.g. "debited ... credited to merchant"), check order
  let type: TransactionType;
  if (isDebit && isCredit) {
    const debitIdx = body.search(DEBIT_REGEX);
    const creditIdx = body.search(CREDIT_REGEX);
    type = debitIdx < creditIdx ? 'expense' : 'income';
  } else {
    type = isCredit ? 'income' : 'expense';
  }

  const bankOrApp = detectBankOrApp(body);
  const merchantOrSender = extractMerchant(body);
  const category = inferCategoryFromSms(body, merchantOrSender, type);
  const paymentMode: PaymentMode = /atm\s*cash|cash\s*withdrawal/i.test(body) ? 'cash' : 'upi';

  const confidence = merchantOrSender !== 'Unknown' ? 0.92 : 0.8;

  return {
    type,
    amountPaise: rupeesToPaise(rupees),
    category,
    paymentMode,
    merchantOrSender,
    bankOrApp,
    confidence,
  };
}
