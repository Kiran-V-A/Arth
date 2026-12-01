import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { CoreTransaction, formatINR, getCategoryMeta } from '../core';
import { colors, getFontFamily, MIN_TOUCH_TARGET, radii, spacing, typography } from '../theme';

interface TransactionRowProps {
  item: CoreTransaction;
  onDelete: (id: string) => void;
}

export const TransactionRow = memo(function TransactionRow({
  item,
  onDelete,
}: TransactionRowProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const meta = getCategoryMeta(item.category);
  const isIncome = item.type === 'income';

  const sourceLabel =
    item.source === 'voice'
      ? t('ledger.sourceVoice')
      : item.source === 'sms'
        ? t('ledger.sourceSms')
        : t('ledger.sourceManual');

  return (
    <View style={styles.row}>
      <View style={[styles.iconCircle, { backgroundColor: `${meta.color}18` }]}>
        <MaterialCommunityIcons name={meta.icon as never} size={22} color={meta.color} />
      </View>

      <View style={styles.body}>
        <Text
          style={[styles.categoryTitle, { fontFamily: getFontFamily(lang, 'bold') }]}
          numberOfLines={1}
        >
          {t(meta.i18nKey)}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.metaTag, { fontFamily: getFontFamily(lang, 'medium') }]}>
            {item.paymentMode === 'cash' ? t('common.cash') : t('common.upi')}
          </Text>
          <Text style={styles.dot}>•</Text>
          <Text style={[styles.metaTag, { fontFamily: getFontFamily(lang, 'regular') }]}>
            {sourceLabel}
          </Text>
          {item.note ? (
            <>
              <Text style={styles.dot}>•</Text>
              <Text
                style={[styles.noteText, { fontFamily: getFontFamily(lang, 'regular') }]}
                numberOfLines={1}
              >
                {item.note}
              </Text>
            </>
          ) : null}
        </View>
      </View>

      <View style={styles.right}>
        <Text
          style={[
            styles.amount,
            { color: isIncome ? colors.success : colors.danger },
          ]}
        >
          {formatINR(isIncome ? item.amountPaise : -item.amountPaise, { showSign: true })}
        </Text>
        <Pressable
          onPress={() => onDelete(item.id)}
          style={styles.deleteBtn}
          accessibilityRole="button"
          accessibilityLabel={t('common.delete')}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  categoryTitle: {
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'nowrap',
  },
  metaTag: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  dot: {
    fontSize: typography.sizes.xs,
    color: colors.border,
  },
  noteText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
  right: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amount: {
    fontSize: typography.sizes.md,
    fontFamily: typography.fontBold,
  },
  deleteBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minTouch: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
  },
});
