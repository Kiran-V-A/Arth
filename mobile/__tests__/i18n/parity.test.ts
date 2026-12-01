import en from '@/src/i18n/en.json';
import kn from '@/src/i18n/kn.json';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe('i18n translation parity (en.json <-> kn.json)', () => {
  it('has identical translation keys in English and Kannada', () => {
    const enKeys = flattenKeys(en);
    const knKeys = flattenKeys(kn);
    expect(knKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(100);
  });
});
