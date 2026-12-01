import { colors, contrastRatio } from '@/src/theme';

describe('WCAG AA contrast verification (>= 4.5:1)', () => {
  const pairs: Array<[string, string, string]> = [
    ['primary on surface', colors.primary, colors.surface],
    ['onPrimary on primary', colors.onPrimary, colors.primary],
    ['onPrimary on primaryDark', colors.onPrimary, colors.primaryDark],
    ['primary on primaryLight', colors.primary, colors.primaryLight],
    ['success on surface', colors.success, colors.surface],
    ['success on successLight', colors.success, colors.successLight],
    ['onSuccess on success', colors.onSuccess, colors.success],
    ['amber on surface', colors.amber, colors.surface],
    ['amber on amberLight', colors.amber, colors.amberLight],
    ['onAmber on amber', colors.onAmber, colors.amber],
    ['danger on surface', colors.danger, colors.surface],
    ['danger on dangerLight', colors.danger, colors.dangerLight],
    ['onDanger on danger', colors.onDanger, colors.danger],
    ['textPrimary on background', colors.textPrimary, colors.background],
    ['textPrimary on surface', colors.textPrimary, colors.surface],
    ['textSecondary on surface', colors.textSecondary, colors.surface],
    ['textSecondary on background', colors.textSecondary, colors.background],
    ['textMuted on surface', colors.textMuted, colors.surface],
  ];

  it.each(pairs)('%s meets WCAG AA (>= 4.5:1)', (_label, fg, bg) => {
    const ratio = contrastRatio(fg, bg);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});
