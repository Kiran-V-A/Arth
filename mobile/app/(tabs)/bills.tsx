import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { BillRecurrence, formatINR, parseRupeeInputToPaise } from '@/src/core';
import { BillCard } from '@/src/components/BillCard';
import { LanguageToggle } from '@/src/components/LanguageToggle';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, getFontFamily, MIN_TOUCH_TARGET, radii, spacing, typography } from '@/src/theme';

function defaultDueDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function BillsScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const bills = useFinanceStore((s) => s.bills);
  const addBill = useFinanceStore((s) => s.addBill);
  const lockBillReserve = useFinanceStore((s) => s.lockBillReserve);
  const markBillPaid = useFinanceStore((s) => s.markBillPaid);
  const deleteBill = useFinanceStore((s) => s.deleteBill);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [dueDate, setDueDate] = useState(defaultDueDate());
  const [recurrence, setRecurrence] = useState<BillRecurrence>('monthly');

  const totals = useMemo(() => {
    let upcomingPaise = 0;
    let reservedPaise = 0;
    for (const b of bills) {
      if (b.status === 'paid') continue;
      upcomingPaise += b.amountPaise;
      reservedPaise += b.reservedPaise;
    }
    return { upcomingPaise, reservedPaise };
  }, [bills]);

  const handleCreate = async () => {
    const amountPaise = parseRupeeInputToPaise(amountText);
    if (!title.trim() || !amountPaise || amountPaise <= 0) return;
    await addBill({
      title: title.trim(),
      amountPaise,
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim()) ? dueDate.trim() : defaultDueDate(),
      recurrence,
    });
    setTitle('');
    setAmountText('');
    setShowForm(false);
  };

  const handleLock = useCallback(
    (id: string, addPaise: number) => {
      void lockBillReserve(id, addPaise);
    },
    [lockBillReserve],
  );

  const handlePaid = useCallback(
    (id: string) => {
      void markBillPaid(id);
    },
    [markBillPaid],
  );

  const handleDelete = useCallback(
    (id: string) => {
      void deleteBill(id);
    },
    [deleteBill],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={bills}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.topRow}>
              <Text style={[styles.title, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {t('bills.title')}
              </Text>
              <LanguageToggle />
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryCard}>
                <Text style={[styles.summaryLabel, { fontFamily: getFontFamily(lang, 'medium') }]}>
                  {t('bills.totalUpcoming')}
                </Text>
                <Text style={styles.summaryValue}>{formatINR(totals.upcomingPaise)}</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={[styles.summaryLabel, { fontFamily: getFontFamily(lang, 'medium') }]}>
                  {t('bills.totalReserved')}
                </Text>
                <Text style={[styles.summaryValue, { color: colors.success }]}>
                  {formatINR(totals.reservedPaise)}
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.addBtn}
              onPress={() => setShowForm((v) => !v)}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons
                name={showForm ? 'close' : 'plus-circle-outline'}
                size={22}
                color={colors.onPrimary}
              />
              <Text style={[styles.addBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {showForm ? t('common.cancel') : t('bills.addBill')}
              </Text>
            </Pressable>

            {showForm && (
              <View style={styles.formCard}>
                <TextInput
                  style={styles.input}
                  placeholder={t('bills.billTitle')}
                  placeholderTextColor={colors.textMuted}
                  value={title}
                  onChangeText={setTitle}
                />
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder={t('bills.billAmount')}
                  placeholderTextColor={colors.textMuted}
                  value={amountText}
                  onChangeText={setAmountText}
                />
                <TextInput
                  style={styles.input}
                  placeholder={t('bills.dueDate')}
                  placeholderTextColor={colors.textMuted}
                  value={dueDate}
                  onChangeText={setDueDate}
                />
                <View style={styles.recRow}>
                  {(['none', 'weekly', 'monthly'] as BillRecurrence[]).map((rec) => {
                    const key =
                      rec === 'none'
                        ? 'bills.recurrenceNone'
                        : rec === 'weekly'
                          ? 'bills.recurrenceWeekly'
                          : 'bills.recurrenceMonthly';
                    const active = recurrence === rec;
                    return (
                      <Pressable
                        key={rec}
                        onPress={() => setRecurrence(rec)}
                        style={[styles.recChip, active && styles.recChipActive]}
                      >
                        <Text
                          style={[
                            styles.recText,
                            active && styles.recTextActive,
                            { fontFamily: getFontFamily(lang, 'semibold') },
                          ]}
                        >
                          {t(key)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Pressable style={styles.saveBtn} onPress={() => void handleCreate()}>
                  <Text style={[styles.addBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
                    {t('common.save')}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <BillCard
            bill={item}
            onLockReserve={handleLock}
            onMarkPaid={handlePaid}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons name="calendar-check-outline" size={44} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('bills.emptyTitle')}
            </Text>
            <Text style={[styles.emptySub, { fontFamily: getFontFamily(lang, 'regular') }]}>
              {t('bills.emptySub')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: spacing.lg, paddingBottom: 100, gap: spacing.md },
  header: { gap: spacing.md },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: typography.sizes.xl, color: colors.textPrimary },
  summaryRow: { flexDirection: 'row', gap: spacing.sm },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  summaryValue: { fontSize: typography.sizes.xl, fontFamily: typography.fontBold, color: colors.textPrimary, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    minHeight: 50,
    borderRadius: radii.md,
  },
  addBtnText: { color: colors.onPrimary, fontSize: typography.sizes.md },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    fontFamily: typography.fontSemiBold,
  },
  recRow: { flexDirection: 'row', gap: spacing.xs },
  recChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  recChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  recText: { fontSize: typography.sizes.xs, color: colors.textPrimary },
  recTextActive: { color: colors.onPrimary },
  saveBtn: {
    backgroundColor: colors.success,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: { alignItems: 'center', padding: spacing.xxxl, gap: spacing.sm },
  emptyTitle: { fontSize: typography.sizes.lg, color: colors.textPrimary },
  emptySub: { fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'center' },
});
