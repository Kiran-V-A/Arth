import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import Svg, { Rect } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  CORE_CONFIG,
  diffDaysIso,
  formatINR,
  getTodayIso,
  runResilienceSimulation,
} from '@/src/core';
import { LanguageToggle } from '@/src/components/LanguageToggle';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, getFontFamily, MIN_TOUCH_TARGET, radii, spacing, typography } from '@/src/theme';

export default function SimulateScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const wallets = useFinanceStore((s) => s.wallets);
  const transactions = useFinanceStore((s) => s.transactions);
  const bills = useFinanceStore((s) => s.bills);
  const updateSettings = useFinanceStore((s) => s.updateSettings);

  const [workLossDays, setWorkLossDays] = useState(3);
  const [dailyMicroSavingsRs, setDailyMicroSavingsRs] = useState(50);
  const [expenseReductionPct, setExpenseReductionPct] = useState(10);

  // Derive historical averages from trailing transactions (pure, memoized)
  const baseline = useMemo(() => {
    const todayIso = getTodayIso();
    let expenseSum = 0;
    let incomeSum = 0;
    const expenseDays = new Set<string>();
    const incomeDays = new Set<string>();

    for (const tx of transactions) {
      const dateStr = tx.occurredAt.slice(0, 10);
      const age = diffDaysIso(dateStr, todayIso);
      if (age < 0 || age > 30) continue;
      if (tx.type === 'expense') {
        expenseSum += tx.amountPaise;
        expenseDays.add(dateStr);
      } else {
        incomeSum += tx.amountPaise;
        incomeDays.add(dateStr);
      }
    }

    const avgDailyExpensePaise =
      expenseDays.size > 0
        ? Math.round(expenseSum / expenseDays.size)
        : CORE_CONFIG.DEFAULT_DAILY_EXPENSE_PAISE;
    const avgDailyIncomePaise =
      incomeDays.size > 0
        ? Math.round(incomeSum / incomeDays.size)
        : CORE_CONFIG.DEFAULT_DAILY_INCOME_PAISE;

    let upcomingBills30dPaise = 0;
    for (const b of bills) {
      if (b.status === 'paid') continue;
      const daysUntil = diffDaysIso(todayIso, b.dueDate);
      if (daysUntil <= 30) {
        upcomingBills30dPaise += Math.max(0, b.amountPaise - b.reservedPaise);
      }
    }

    return {
      liquidBalancePaise: wallets.cashPaise + wallets.digitalPaise,
      avgDailyExpensePaise,
      avgDailyIncomePaise,
      upcomingBills30dPaise,
    };
  }, [wallets, transactions, bills]);

  const sim = useMemo(
    () =>
      runResilienceSimulation({
        ...baseline,
        workLossDays,
        dailyMicroSavingsPaise: dailyMicroSavingsRs * 100,
        expenseReductionPct,
      }),
    [baseline, workLossDays, dailyMicroSavingsRs, expenseReductionPct],
  );

  const gaugeRatio = Math.min(1, sim.currentRunwayDays / 30);
  const gaugeColor =
    sim.currentRunwayDays >= 14
      ? colors.success
      : sim.currentRunwayDays >= 7
        ? colors.amberRing
        : colors.dangerRing;

  const handleAcceptTarget = async () => {
    // 30 days of recommended daily reserve sets the emergency goal
    const newGoalPaise = sim.recommendedDailySavePaise * 30;
    await updateSettings({ emergencyGoalPaise: newGoalPaise });
    Alert.alert(t('simulate.acceptedToast'));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Text style={[styles.title, { fontFamily: getFontFamily(lang, 'bold') }]}>
            {t('simulate.title')}
          </Text>
          <LanguageToggle />
        </View>

        {/* Runway Gauge Card */}
        <View style={styles.gaugeCard}>
          <Text style={[styles.bufferHeadline, { fontFamily: getFontFamily(lang, 'bold') }]}>
            {t('simulate.currentBuffer', { days: sim.currentRunwayDays })}
          </Text>

          <Svg width="100%" height={18} viewBox="0 0 300 18">
            <Rect x={0} y={2} width={300} height={14} rx={7} fill={colors.surfaceAlt} />
            <Rect
              x={0}
              y={2}
              width={Math.max(12, Math.round(300 * gaugeRatio))}
              height={14}
              rx={7}
              fill={gaugeColor}
            />
          </Svg>

          <View style={styles.metaRow}>
            <MaterialCommunityIcons name="calendar-alert" size={18} color={colors.textSecondary} />
            <Text style={[styles.metaText, { fontFamily: getFontFamily(lang, 'medium') }]}>
              {t('simulate.zeroDate', { date: sim.zeroBalanceDateIso })}
            </Text>
          </View>

          <View
            style={[
              styles.shortfallPill,
              {
                backgroundColor:
                  sim.projectedShortfallPaise > 0 ? colors.dangerLight : colors.successLight,
              },
            ]}
          >
            <Text
              style={[
                styles.shortfallText,
                {
                  color: sim.projectedShortfallPaise > 0 ? colors.danger : colors.success,
                  fontFamily: getFontFamily(lang, 'bold'),
                },
              ]}
            >
              {sim.projectedShortfallPaise > 0
                ? t('simulate.projectedShortfall', {
                    amount: formatINR(sim.projectedShortfallPaise),
                  })
                : t('simulate.noShortfall')}
            </Text>
          </View>
        </View>

        {/* Slider 1: Unplanned Work Loss (0-15 days) */}
        <View style={styles.sliderCard}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.sliderLabel, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('simulate.workLossLabel')}
            </Text>
            <Text style={styles.sliderValue}>
              {t('simulate.workLossValue', { days: workLossDays })}
            </Text>
          </View>
          <Slider
            minimumValue={0}
            maximumValue={15}
            step={1}
            value={workLossDays}
            onValueChange={setWorkLossDays}
            minimumTrackTintColor={colors.dangerRing}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.danger}
          />
        </View>

        {/* Slider 2: Daily Micro-Savings (Rs 10-200/day) */}
        <View style={styles.sliderCard}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.sliderLabel, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('simulate.microSavingsLabel')}
            </Text>
            <Text style={[styles.sliderValue, { color: colors.success }]}>
              {t('simulate.microSavingsValue', { amount: formatINR(dailyMicroSavingsRs * 100) })}
            </Text>
          </View>
          <Slider
            minimumValue={10}
            maximumValue={200}
            step={10}
            value={dailyMicroSavingsRs}
            onValueChange={setDailyMicroSavingsRs}
            minimumTrackTintColor={colors.success}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.success}
          />
          <Text style={[styles.helperText, { fontFamily: getFontFamily(lang, 'medium') }]}>
            {t('simulate.runwayExtension', {
              d30: sim.runwayExtension30dDays,
              d60: sim.runwayExtension60dDays,
              d90: sim.runwayExtension90dDays,
            })}
          </Text>
        </View>

        {/* Slider 3: Expense Reduction (5%-30%) */}
        <View style={styles.sliderCard}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.sliderLabel, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('simulate.expenseCutLabel')}
            </Text>
            <Text style={[styles.sliderValue, { color: colors.primary }]}>
              {t('simulate.expenseCutValue', { pct: expenseReductionPct })}
            </Text>
          </View>
          <Slider
            minimumValue={5}
            maximumValue={30}
            step={5}
            value={expenseReductionPct}
            onValueChange={setExpenseReductionPct}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.primary}
          />
          <Text style={[styles.helperText, { fontFamily: getFontFamily(lang, 'medium') }]}>
            {t('simulate.expenseBridge', {
              amount: formatINR(sim.expenseReductionMonthlyPaise),
              pct: sim.shortfallBridgedPct,
            })}
          </Text>
        </View>

        {/* Actionable Recommendation Card */}
        <View style={styles.recCard}>
          <View style={styles.recHeader}>
            <MaterialCommunityIcons name="shield-check" size={24} color={colors.primary} />
            <Text style={[styles.recTitle, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('simulate.recommendationTitle')}
            </Text>
          </View>
          <Text style={[styles.recBody, { fontFamily: getFontFamily(lang, 'regular') }]}>
            {t('simulate.recommendationBody', {
              amount: formatINR(sim.recommendedDailySavePaise),
            })}
          </Text>
          <Pressable
            style={styles.acceptBtn}
            onPress={() => void handleAcceptTarget()}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="check-circle" size={20} color={colors.onPrimary} />
            <Text style={[styles.acceptBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('simulate.acceptTarget')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: 100, gap: spacing.md },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: typography.sizes.xl, color: colors.textPrimary },
  gaugeCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  bufferHeadline: { fontSize: typography.sizes.xl, color: colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 4 },
  metaText: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  shortfallPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    marginTop: 4,
  },
  shortfallText: { fontSize: typography.sizes.sm },
  sliderCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sliderLabel: { fontSize: typography.sizes.md, color: colors.textPrimary },
  sliderValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.fontBold,
    color: colors.danger,
  },
  helperText: { fontSize: typography.sizes.xs, color: colors.textSecondary, lineHeight: 18 },
  recCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.primary,
    gap: spacing.sm,
  },
  recHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  recTitle: { fontSize: typography.sizes.lg, color: colors.primary },
  recBody: { fontSize: typography.sizes.sm, color: colors.textPrimary, lineHeight: 20 },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.md,
    marginTop: spacing.xs,
  },
  acceptBtnText: { fontSize: typography.sizes.md, color: colors.onPrimary },
});
