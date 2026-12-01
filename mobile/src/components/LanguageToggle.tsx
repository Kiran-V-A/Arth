import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFinanceStore } from '../store/useFinanceStore';
import { colors, MIN_TOUCH_TARGET, radii, spacing, typography } from '../theme';

export function LanguageToggle() {
  const { i18n } = useTranslation();
  const toggleLanguage = useFinanceStore((s) => s.toggleLanguage);
  const isKn = i18n.language === 'kn';

  return (
    <Pressable
      onPress={() => {
        void toggleLanguage();
      }}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Toggle language between Kannada and English"
    >
      <Text style={[styles.label, isKn ? styles.active : styles.inactive]}>ಕನ್ನಡ</Text>
      <Text style={styles.divider}>|</Text>
      <Text style={[styles.label, !isKn ? styles.active : styles.inactive]}>EN</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 96,
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    fontSize: typography.sizes.sm,
  },
  active: {
    color: colors.primary,
    fontFamily: typography.fontBold,
  },
  inactive: {
    color: colors.textSecondary,
    fontFamily: typography.fontRegular,
  },
  divider: {
    color: colors.border,
    fontSize: typography.sizes.sm,
  },
});
