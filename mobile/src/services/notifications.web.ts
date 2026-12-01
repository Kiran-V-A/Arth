import type { CoreBill } from '../core';

export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}

export async function scheduleArthSaathiReminders(
  _bills: CoreBill[],
  _lang: 'en' | 'kn',
): Promise<boolean> {
  return false;
}

export async function notifySafeToSpendBreach(
  _deficitPaise: number,
  _lang: 'en' | 'kn',
): Promise<void> {
  // Local scheduled notifications are native Android/iOS only
}
