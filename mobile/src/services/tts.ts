import * as Speech from 'expo-speech';
import { formatINR, SafeToSpendResult } from '../core';

export interface TtsCapability {
  available: boolean;
  kannadaSupported: boolean;
}

export async function checkTtsCapability(): Promise<TtsCapability> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    if (!voices || voices.length === 0) {
      return { available: true, kannadaSupported: false };
    }
    const hasKn = voices.some((v) => v.language?.toLowerCase().startsWith('kn'));
    return { available: true, kannadaSupported: hasKn };
  } catch {
    return { available: false, kannadaSupported: false };
  }
}

export async function speakSafeToSpendSummary(
  safe: SafeToSpendResult,
  lang: 'en' | 'kn',
): Promise<void> {
  try {
    Speech.stop();
    const cap = await checkTtsCapability();
    const useKn = lang === 'kn' && cap.kannadaSupported;

    const amountStr = formatINR(safe.safeToSpendPaise).replace('₹', '');
    let text: string;

    if (useKn) {
      text = safe.nextBillDue
        ? `ಇಂದು ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ${amountStr} ರೂಪಾಯಿ ಖರ್ಚು ಮಾಡಬಹುದು. ${safe.nextBillDue.title} ಬಿಲ್ ${safe.nextBillDue.daysUntilDue} ದಿನಗಳಲ್ಲಿ ಬಾಕಿ ಇದೆ.`
        : `ಇಂದು ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ${amountStr} ರೂಪಾಯಿ ಖರ್ಚು ಮಾಡಬಹುದು.`;
    } else {
      text = safe.nextBillDue
        ? `You can safely spend ${amountStr} rupees today. ${safe.nextBillDue.title} is due in ${safe.nextBillDue.daysUntilDue} days.`
        : `You can safely spend ${amountStr} rupees today. All upcoming bills are covered.`;
    }

    Speech.speak(text, {
      language: useKn ? 'kn-IN' : 'en-IN',
      rate: 0.92,
    });
  } catch {
    // Gracefully no-op if TTS engine unavailable
  }
}
