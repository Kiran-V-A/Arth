import { extractAmountFromSpeech, parseVoiceTranscriptMock } from '@/src/core/voiceParserMock';

describe('voiceParserMock (Kannada / Kanglish / English)', () => {
  it('parses fixture 1: "Petrol ge nooru ippathu rupayi kharchu aayitu"', () => {
    const res = parseVoiceTranscriptMock('Petrol ge nooru ippathu rupayi kharchu aayitu');
    expect(res.type).toBe('expense');
    expect(res.amountPaise).toBe(12_000);
    expect(res.category).toBe('fuel');
    expect(res.paymentMode).toBe('cash');
    expect(res.needsManualReview).toBe(false);
  });

  it('parses fixture 2: "Swiggy payout 950 bandide"', () => {
    const res = parseVoiceTranscriptMock('Swiggy payout 950 bandide');
    expect(res.type).toBe('income');
    expect(res.amountPaise).toBe(95_000);
    expect(res.category).toBe('delivery_payout');
    expect(res.paymentMode).toBe('upi');
    expect(res.needsManualReview).toBe(false);
  });

  it('parses fixture 3: "Nanna ivattina earning 850 rupees"', () => {
    const res = parseVoiceTranscriptMock('Nanna ivattina earning 850 rupees');
    expect(res.type).toBe('income');
    expect(res.amountPaise).toBe(85_000);
    expect(res.category).toBe('daily_earning');
    expect(res.needsManualReview).toBe(false);
  });

  it('parses fixture 4: "Evening earnings 650 cash"', () => {
    const res = parseVoiceTranscriptMock('Evening earnings 650 cash');
    expect(res.type).toBe('income');
    expect(res.amountPaise).toBe(65_000);
    expect(res.category).toBe('daily_earning');
    expect(res.paymentMode).toBe('cash');
    expect(res.needsManualReview).toBe(false);
  });

  it('parses compound Kannada number words and Kannada script', () => {
    expect(extractAmountFromSpeech('eradu nooru aivathu')).toBe(250);
    expect(extractAmountFromSpeech('ondu saavira aidu nooru')).toBe(1500);
    expect(extractAmountFromSpeech('ಹೂವು ಸ್ಟಾಕ್ ಎರಡು ನೂರು ಐವತ್ತು ಖರ್ಚು')).toBe(250);
    expect(extractAmountFromSpeech('ಪೆಟ್ರೋಲ್ ೧೮೦ ಖರ್ಚು')).toBe(180);
  });

  it('flags low confidence / missing amount for manual review', () => {
    const res = parseVoiceTranscriptMock('hello testing microphone');
    expect(res.amountPaise).toBeNull();
    expect(res.needsManualReview).toBe(true);
    expect(res.confidence).toBeLessThan(0.65);
  });
});
