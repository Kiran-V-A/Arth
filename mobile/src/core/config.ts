import { CategoryId, TransactionType } from './types';

export const CORE_CONFIG = {
  /** Default bill lookahead window in days */
  DEFAULT_LOOKAHEAD_DAYS: 14,
  /** Allowed lookahead window options */
  LOOKAHEAD_OPTIONS: [7, 14, 30] as const,
  /** Below this daily Safe-to-Spend (Rs 300), status becomes Amber */
  AMBER_DAILY_THRESHOLD_PAISE: 30_000,
  /** Minimum days of income history required to produce a 7-day forecast */
  MIN_FORECAST_HISTORY_DAYS: 7,
  /** Days of history needed to upgrade to backend ML forecasting */
  ML_FORECAST_MIN_DAYS: 21,
  /** Fallback average daily expense when user has no ledger history (Rs 350/day) */
  DEFAULT_DAILY_EXPENSE_PAISE: 35_000,
  /** Fallback average daily income when user has no ledger history (Rs 750/day) */
  DEFAULT_DAILY_INCOME_PAISE: 75_000,
  /** Voice intent confidence threshold below which manual review is highlighted */
  VOICE_LOW_CONFIDENCE_THRESHOLD: 0.65,
  /** Maximum voice recording duration in seconds */
  MAX_VOICE_RECORDING_SECONDS: 15,
} as const;

export interface CategoryMeta {
  id: CategoryId;
  type: TransactionType;
  icon: string; // MaterialCommunityIcons name
  color: string;
  i18nKey: string;
}

export const CATEGORIES: readonly CategoryMeta[] = [
  {
    id: 'delivery_payout',
    type: 'income',
    icon: 'moped',
    color: '#0D5C63',
    i18nKey: 'categories.delivery_payout',
  },
  {
    id: 'daily_earning',
    type: 'income',
    icon: 'cash-multiple',
    color: '#117A65',
    i18nKey: 'categories.daily_earning',
  },
  {
    id: 'tips',
    type: 'income',
    icon: 'hand-coin',
    color: '#1D8348',
    i18nKey: 'categories.tips',
  },
  {
    id: 'other_income',
    type: 'income',
    icon: 'plus-circle',
    color: '#2E7D32',
    i18nKey: 'categories.other_income',
  },
  {
    id: 'fuel',
    type: 'expense',
    icon: 'gas-station',
    color: '#C85A17',
    i18nKey: 'categories.fuel',
  },
  {
    id: 'food',
    type: 'expense',
    icon: 'food',
    color: '#B9770E',
    i18nKey: 'categories.food',
  },
  {
    id: 'stock',
    type: 'expense',
    icon: 'flower',
    color: '#8E44AD',
    i18nKey: 'categories.stock',
  },
  {
    id: 'rent',
    type: 'expense',
    icon: 'home-city',
    color: '#2874A6',
    i18nKey: 'categories.rent',
  },
  {
    id: 'emi',
    type: 'expense',
    icon: 'motorbike',
    color: '#A93226',
    i18nKey: 'categories.emi',
  },
  {
    id: 'utilities',
    type: 'expense',
    icon: 'lightning-bolt',
    color: '#D68910',
    i18nKey: 'categories.utilities',
  },
  {
    id: 'medical',
    type: 'expense',
    icon: 'medical-bag',
    color: '#C0392B',
    i18nKey: 'categories.medical',
  },
  {
    id: 'maintenance',
    type: 'expense',
    icon: 'wrench',
    color: '#5D6D7E',
    i18nKey: 'categories.maintenance',
  },
  {
    id: 'family',
    type: 'expense',
    icon: 'account-group',
    color: '#1F618D',
    i18nKey: 'categories.family',
  },
  {
    id: 'other_expense',
    type: 'expense',
    icon: 'dots-horizontal-circle',
    color: '#566573',
    i18nKey: 'categories.other_expense',
  },
] as const;

export function getCategoryMeta(id: CategoryId): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}
