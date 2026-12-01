/**
 * ArthSaathi Design System — Single Source of Truth
 * High-contrast, outdoor-sunlight legible palette meeting WCAG AA (>= 4.5:1).
 */

export const colors = {
  // Brand / Trust (Deep Teal)
  primary: '#0D5C63',
  primaryDark: '#083D42',
  primaryLight: '#E6F4F5',
  onPrimary: '#FFFFFF',

  // Status: Green (On Track)
  success: '#0E6B47',
  successLight: '#E7F6EF',
  onSuccess: '#FFFFFF',

  // Status: Amber (Tight Margin)
  amber: '#9A5500',
  amberRing: '#D97706',
  amberLight: '#FFF8EB',
  onAmber: '#FFFFFF',

  // Status: Coral Red (Bill Deficit Risk)
  danger: '#B91C1C',
  dangerRing: '#DC2626',
  dangerLight: '#FEF2F2',
  onDanger: '#FFFFFF',

  // Surfaces & Neutrals
  background: '#F4F7F8',
  surface: '#FFFFFF',
  surfaceAlt: '#EBF1F2',
  border: '#D1DCE0',

  // Typography
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#52606D',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const typography = {
  fontRegular: 'Nunito_400Regular',
  fontMedium: 'Nunito_500Medium',
  fontSemiBold: 'Nunito_600SemiBold',
  fontBold: 'Nunito_700Bold',
  fontKannadaRegular: 'NotoSansKannada_400Regular',
  fontKannadaSemiBold: 'NotoSansKannada_600SemiBold',
  fontKannadaBold: 'NotoSansKannada_700Bold',

  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    hero: 38,
  },
} as const;

export const MIN_TOUCH_TARGET = 48;

export function getFontFamily(
  lang: string,
  weight: 'regular' | 'medium' | 'semibold' | 'bold' = 'regular',
): string {
  if (lang === 'kn') {
    if (weight === 'bold') return typography.fontKannadaBold;
    if (weight === 'semibold' || weight === 'medium') return typography.fontKannadaSemiBold;
    return typography.fontKannadaRegular;
  }
  switch (weight) {
    case 'bold':
      return typography.fontBold;
    case 'semibold':
      return typography.fontSemiBold;
    case 'medium':
      return typography.fontMedium;
    default:
      return typography.fontRegular;
  }
}

/**
 * WCAG 2.1 relative luminance & contrast ratio helpers (verified in unit tests).
 */
export function hexToRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = hexToRelativeLuminance(foregroundHex);
  const l2 = hexToRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}
