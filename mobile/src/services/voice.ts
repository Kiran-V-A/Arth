import { ParsedVoiceIntent, parseVoiceTranscriptMock } from '../core';
import { getStoredAuthToken } from './auth';

export const VOICE_SAMPLE_PHRASES = [
  'Petrol ge nooru ippathu rupayi kharchu aayitu',
  'Swiggy payout 950 bandide',
  'Nanna ivattina earning 850 rupees',
  'Evening earnings 650 cash',
] as const;

export interface VoicePipelineService {
  readonly mode: 'mock' | 'remote';
  parseAudio(audioUri: string | null, language: 'en' | 'kn'): Promise<ParsedVoiceIntent>;
  parseText(transcript: string): Promise<ParsedVoiceIntent>;
}

let mockPhraseCursor = 0;

export class MockVoicePipelineService implements VoicePipelineService {
  readonly mode = 'mock' as const;

  async parseAudio(_audioUri: string | null, _language: 'en' | 'kn'): Promise<ParsedVoiceIntent> {
    const phrase = VOICE_SAMPLE_PHRASES[mockPhraseCursor % VOICE_SAMPLE_PHRASES.length];
    mockPhraseCursor += 1;
    return parseVoiceTranscriptMock(phrase);
  }

  async parseText(transcript: string): Promise<ParsedVoiceIntent> {
    return parseVoiceTranscriptMock(transcript);
  }
}

export class RemoteVoicePipelineService implements VoicePipelineService {
  readonly mode = 'remote' as const;
  private readonly apiUrl: string;
  private readonly fallback = new MockVoicePipelineService();

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl.replace(/\/$/, '');
  }

  async parseAudio(audioUri: string | null, language: 'en' | 'kn'): Promise<ParsedVoiceIntent> {
    if (!audioUri) return this.fallback.parseAudio(null, language);
    try {
      const token = await getStoredAuthToken();
      const formData = new FormData();
      formData.append('language', language);
      formData.append('audio', {
        uri: audioUri,
        name: 'recording.m4a',
        type: 'audio/m4a',
      } as unknown as Blob);

      const response = await fetch(`${this.apiUrl}/voice/parse`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });

      if (!response.ok) {
        return this.fallback.parseAudio(audioUri, language);
      }

      const data = (await response.json()) as {
        transcript: string;
        type: 'income' | 'expense';
        amount_paise: number | null;
        category: ParsedVoiceIntent['category'];
        payment_mode: 'cash' | 'upi';
        confidence: number;
      };

      return {
        transcript: data.transcript,
        type: data.type,
        amountPaise: data.amount_paise,
        category: data.category,
        paymentMode: data.payment_mode,
        confidence: data.confidence,
        needsManualReview: data.amount_paise === null || data.confidence < 0.65,
      };
    } catch {
      return this.fallback.parseAudio(audioUri, language);
    }
  }

  async parseText(transcript: string): Promise<ParsedVoiceIntent> {
    return parseVoiceTranscriptMock(transcript);
  }
}

export function getVoicePipelineService(): VoicePipelineService {
  const useMocks = process.env.EXPO_PUBLIC_USE_MOCKS !== 'false';
  const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
  return useMocks ? new MockVoicePipelineService() : new RemoteVoicePipelineService(apiUrl);
}
