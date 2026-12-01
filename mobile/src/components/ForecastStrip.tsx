import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { ForecastResult, formatINR } from '../core';
import { colors, getFontFamily, radii, spacing, typography } from '../theme';

const DAY_LABELS_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_LABELS_KN = ['ಭಾ', 'ಸೋ', 'ಮಂ', 'ಬು', 'ಗು', 'ಶು', 'ಶ'];

interface ForecastStripProps {
  forecast: ForecastResult;
}

export function ForecastStrip({ forecast }: ForecastStripProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  if (forecast.status === 'insufficient_data') {
    return (
      <View style={styles.card}>
        <Text style={[styles.title, { fontFamily: getFontFamily(lang, 'bold') }]}>
          {t('home.forecastTitle')}
        </Text>
        <Text style={[styles.emptyText, { fontFamily: getFontFamily(lang, 'regular') }]}>
          {t('home.forecastNotEnough', { count: forecast.daysOfData })}
        </Text>
      </View>
    );
  }

  const maxDaily = Math.max(1, ...forecast.daily.map((d) => d.maxPaise));
  const confKey =
    forecast.confidence === 'high'
      ? 'home.confidenceHigh'
      : forecast.confidence === 'medium'
        ? 'home.confidenceMedium'
        : 'home.confidenceLow';

  const dayLabels = lang === 'kn' ? DAY_LABELS_KN : DAY_LABELS_EN;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { fontFamily: getFontFamily(lang, 'bold') }]}>
          {t('home.forecastTitle')}
        </Text>
        <View style={styles.confBadge}>
          <Text style={[styles.confText, { fontFamily: getFontFamily(lang, 'semibold') }]}>
            {t(confKey)}
          </Text>
        </View>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.metricCol}>
          <Text style={[styles.metricLabel, { fontFamily: getFontFamily(lang, 'regular') }]}>
            {t('home.forecastMin')}
          </Text>
          <Text style={styles.metricValue}>{formatINR(forecast.totalMinPaise)}</Text>
        </View>
        <View style={styles.metricCol}>
          <Text style={[styles.metricLabel, { fontFamily: getFontFamily(lang, 'semibold') }]}>
            {t('home.forecastExpected')}
          </Text>
          <Text style={[styles.metricValue, styles.expectedValue]}>
            {formatINR(forecast.totalExpectedPaise)}
          </Text>
        </View>
        <View style={styles.metricCol}>
          <Text style={[styles.metricLabel, { fontFamily: getFontFamily(lang, 'regular') }]}>
            {t('home.forecastMax')}
          </Text>
          <Text style={styles.metricValue}>{formatINR(forecast.totalMaxPaise)}</Text>
        </View>
      </View>

      {/* Hand-built SVG 7-day bar strip */}
      <View style={styles.barsRow}>
        {forecast.daily.map((pt) => {
          const h = Math.max(8, Math.round((pt.expectedPaise / maxDaily) * 44));
          return (
            <View key={pt.dateIso} style={styles.barCol}>
              <Svg width={24} height={48}>
                <Rect
                  x={4}
                  y={48 - h}
                  width={16}
                  height={h}
                  rx={4}
                  fill={colors.primary}
                />
              </Svg>
              <Text style={[styles.dayLabel, { fontFamily: getFontFamily(lang, 'semibold') }]}>
                {dayLabels[pt.dayOfWeek]}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
  },
  confBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  confText: {
    fontSize: typography.sizes.xs,
    color: colors.primary,
  },
  emptyText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  metricCol: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: typography.sizes.md,
    fontFamily: typography.fontBold,
    color: colors.textPrimary,
  },
  expectedValue: {
    color: colors.primary,
    fontSize: typography.sizes.lg,
  },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: spacing.xs,
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
  },
  dayLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
