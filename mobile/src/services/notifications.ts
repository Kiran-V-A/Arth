import * as Notifications from 'expo-notifications';
import { CoreBill, diffDaysIso, formatINR, getTodayIso } from '../core';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Schedules:
 * 1. Daily evening logging reminder (8:00 PM)
 * 2. Bill due-in-3-days alerts for unpaid upcoming bills
 */
export async function scheduleArthSaathiReminders(
  bills: CoreBill[],
  lang: 'en' | 'kn',
): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (!granted) return false;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    // 1. Daily evening reminder at 20:00
    await Notifications.scheduleNotificationAsync({
      content: {
        title: lang === 'kn' ? 'ಅರ್ಥಸಾಥಿ — ಇಂದಿನ ಲೆಕ್ಕ' : 'ArthSaathi — Evening Log',
        body:
          lang === 'kn'
            ? 'ಇಂದಿನ ಸಂಪಾದನೆ ಮತ್ತು ಖರ್ಚನ್ನು 10 ಸೆಕೆಂಡ್‌ನಲ್ಲಿ ಧ್ವನಿ ಮೂಲಕ ದಾಖಲಿಸಿ.'
            : 'Take 10 seconds to voice-log today’s earnings and expenses.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 20,
        minute: 0,
      },
    });

    // 2. Bill due in 3 days reminders
    const todayIso = getTodayIso();
    for (const bill of bills) {
      if (bill.status === 'paid') continue;
      const daysUntil = diffDaysIso(todayIso, bill.dueDate);
      if (daysUntil >= 1 && daysUntil <= 3) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title:
              lang === 'kn'
                ? `ಬಿಲ್ ಎಚ್ಚರಿಕೆ: ${bill.title}`
                : `Bill Due Soon: ${bill.title}`,
            body:
              lang === 'kn'
                ? `${bill.title} (${formatINR(bill.amountPaise)}) ${daysUntil} ದಿನಗಳಲ್ಲಿ ಕಟ್ಟಬೇಕು.`
                : `${bill.title} (${formatINR(bill.amountPaise)}) is due in ${daysUntil} day(s).`,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 60,
          },
        });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function notifySafeToSpendBreach(deficitPaise: number, lang: 'en' | 'kn'): Promise<void> {
  if (deficitPaise <= 0) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: lang === 'kn' ? 'ಬಿಲ್ ಅಪಾಯ ಎಚ್ಚರಿಕೆ' : 'Safe-to-Spend Alert',
        body:
          lang === 'kn'
            ? `ಮುಂದಿನ ಬಿಲ್‌ಗಳಿಗೆ ${formatINR(deficitPaise)} ಕೊರತೆಯಿದೆ.`
            : `Upcoming bills are short by ${formatINR(deficitPaise)}. Pause non-essential spend.`,
      },
      trigger: null,
    });
  } catch {
    // ignore if notifications unavailable
  }
}
