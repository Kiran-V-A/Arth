export interface RawSmsMessage {
  id: string;
  sender: string;
  body: string;
  receivedAt: string;
}

export interface SmsInboxReader {
  readonly mode: 'mock' | 'android_native';
  isSupported(): boolean;
  readRecentBankSms(limit?: number): Promise<RawSmsMessage[]>;
}

export const SAMPLE_BANK_SMS_LIST: RawSmsMessage[] = [
  {
    id: 'sms-1',
    sender: 'VM-HDFCBK',
    body: 'Rs.450.00 debited from A/c XX1234 on 01-12-26 to VPA hppetrol@okhdfcbank (UPI Ref 6335123456).',
    receivedAt: new Date().toISOString(),
  },
  {
    id: 'sms-2',
    sender: 'AD-SBIUPI',
    body: 'Your A/c X5678 is credited by Rs.950.00 on 01Dec26 by transfer from Swiggy Ltd -SBI',
    receivedAt: new Date().toISOString(),
  },
  {
    id: 'sms-3',
    sender: 'AX-GPAY',
    body: 'You paid ₹250 to KR Market Flower Wholesale on Google Pay. UPI Ref 1122334455.',
    receivedAt: new Date().toISOString(),
  },
];

/**
 * Default MockSmsInboxReader (works in Expo Go without READ_SMS).
 * Real Android inbox reading requires a native module + READ_SMS permission
 * (restricted on Google Play; requires an Expo Dev Build).
 */
export class MockSmsInboxReader implements SmsInboxReader {
  readonly mode = 'mock' as const;

  isSupported(): boolean {
    return true;
  }

  async readRecentBankSms(limit = 5): Promise<RawSmsMessage[]> {
    return SAMPLE_BANK_SMS_LIST.slice(0, limit);
  }
}

export function getSmsInboxReader(): SmsInboxReader {
  return new MockSmsInboxReader();
}
