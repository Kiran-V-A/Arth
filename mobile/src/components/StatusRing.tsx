import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { formatINR, SafeToSpendStatus } from '../core';
import { colors, getFontFamily, spacing, typography } from '../theme';

interface StatusRingProps {
  safeToSpendPaise: number;
  liquidBalancePaise: number;
  status: SafeToSpendStatus;
  statusLabel: string;
  caption: string;
  language: string;
  size?: number;
}

export function StatusRing({
  safeToSpendPaise,
  liquidBalancePaise,
  status,
  statusLabel,
  caption,
  language,
  size = 224,
}: StatusRingProps) {
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Fill ratio based on safe-to-spend relative to a healthy daily target (Rs 1000) or liquid balance
  const targetRef = Math.max(50_000, Math.min(100_000, liquidBalancePaise || 50_000));
  const progress =
    status === 'red'
      ? 0.14
      : Math.max(0.22, Math.min(1, safeToSpendPaise / targetRef));
  const strokeDashoffset = circumference * (1 - progress);

  const ringColor =
    status === 'green'
      ? colors.success
      : status === 'amber'
        ? colors.amberRing
        : colors.dangerRing;

  const badgeBg =
    status === 'green'
      ? colors.successLight
      : status === 'amber'
        ? colors.amberLight
        : colors.dangerLight;

  const badgeText =
    status === 'green'
      ? colors.success
      : status === 'amber'
        ? colors.amber
        : colors.danger;

  return (
    <View
      style={styles.wrapper}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${caption} ${formatINR(safeToSpendPaise)}, ${statusLabel}`}
    >
      <View style={[styles.ringContainer, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.surfaceAlt}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
        <View style={styles.centerContent}>
          <Text
            style={[
              styles.caption,
              { fontFamily: getFontFamily(language, 'medium') },
            ]}
            numberOfLines={2}
          >
            {caption}
          </Text>
          <Text
            style={[
              styles.amount,
              { fontFamily: typography.fontBold, color: colors.textPrimary },
            ]}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {formatINR(safeToSpendPaise)}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
            <Text
              style={[
                styles.statusText,
                { color: badgeText, fontFamily: getFontFamily(language, 'bold') },
              ]}
            >
              {statusLabel}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  caption: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  amount: {
    fontSize: typography.sizes.hero,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
  },
  statusText: {
    fontSize: typography.sizes.xs,
  },
});
