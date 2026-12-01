import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  authenticateWithBiometrics,
  hasBiometricHardware,
  verifyAppPin,
} from '@/src/services/appLock';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, getFontFamily, MIN_TOUCH_TARGET, radii, spacing, typography } from '@/src/theme';

export default function LockScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const setUnlocked = useFinanceStore((s) => s.setUnlocked);

  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    void hasBiometricHardware().then((ok) => {
      setBioAvailable(ok);
      if (ok) {
        void authenticateWithBiometrics(t('lock.title')).then((passed) => {
          if (passed) setUnlocked();
        });
      }
    });
  }, [setUnlocked, t]);

  const handleBiometric = async () => {
    const passed = await authenticateWithBiometrics(t('lock.title'));
    if (passed) setUnlocked();
  };

  const handlePinVerify = async () => {
    setError(false);
    const ok = await verifyAppPin(pin);
    if (ok) {
      setUnlocked();
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="lock-outline" size={40} color={colors.primary} />
        </View>
        <Text style={[styles.title, { fontFamily: getFontFamily(lang, 'bold') }]}>
          {t('lock.title')}
        </Text>

        {bioAvailable && (
          <Pressable style={styles.bioBtn} onPress={() => void handleBiometric()}>
            <MaterialCommunityIcons name="fingerprint" size={24} color={colors.onPrimary} />
            <Text style={[styles.bioText, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('lock.biometricBtn')}
            </Text>
          </Pressable>
        )}

        <Text style={[styles.sub, { fontFamily: getFontFamily(lang, 'regular') }]}>
          {t('lock.enterPin')}
        </Text>

        <TextInput
          style={styles.pinInput}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          value={pin}
          onChangeText={setPin}
          placeholder="••••"
          placeholderTextColor={colors.textMuted}
        />

        {error && <Text style={styles.errText}>{t('lock.wrongPin')}</Text>}

        <Pressable style={styles.unlockBtn} onPress={() => void handlePinVerify()}>
          <Text style={[styles.bioText, { fontFamily: getFontFamily(lang, 'bold') }]}>
            {t('lock.unlock')}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: spacing.xxl, justifyContent: 'center', gap: spacing.md },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: radii.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: { fontSize: typography.sizes.xl, color: colors.textPrimary, textAlign: 'center' },
  sub: { fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'center' },
  bioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    minHeight: 54,
    borderRadius: radii.lg,
  },
  bioText: { fontSize: typography.sizes.md, color: colors.onPrimary },
  pinInput: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    minHeight: 54,
    textAlign: 'center',
    fontSize: typography.sizes.xxl,
    letterSpacing: 12,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
  },
  errText: { color: colors.danger, textAlign: 'center', fontFamily: typography.fontSemiBold },
  unlockBtn: {
    backgroundColor: colors.primaryDark,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
