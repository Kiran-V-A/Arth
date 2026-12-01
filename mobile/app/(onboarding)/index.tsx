import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import {
  LanguageCode,
  OccupationType,
  parseRupeeInputToPaise,
  PayoutFrequency,
} from '@/src/core';
import { getAuthProvider } from '@/src/services/auth';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, getFontFamily, MIN_TOUCH_TARGET, radii, spacing, typography } from '@/src/theme';

const OCCUPATIONS: { id: OccupationType; icon: string }[] = [
  { id: 'delivery_rider', icon: 'moped' },
  { id: 'auto_driver', icon: 'rickshaw' },
  { id: 'street_vendor', icon: 'flower' },
  { id: 'daily_wage', icon: 'hammer-wrench' },
  { id: 'other', icon: 'briefcase' },
];

const PAYOUTS: PayoutFrequency[] = ['daily', 'weekly', 'biweekly', 'monthly'];

const DEMO_PHONE = '9845012345';
const DEMO_OTP = '123456';

export default function OnboardingScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const existingUser = useFinanceStore((s) => s.user);
  const setLanguage = useFinanceStore((s) => s.setLanguage);
  const completeOnboarding = useFinanceStore((s) => s.completeOnboarding);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [lang, setLang] = useState<LanguageCode>(i18n.language === 'kn' ? 'kn' : 'en');
  const [name, setName] = useState(existingUser?.name ?? '');
  const [phone, setPhone] = useState(existingUser?.phone ?? '');
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [occupation, setOccupation] = useState<OccupationType>('delivery_rider');
  const [payoutFrequency, setPayoutFrequency] = useState<PayoutFrequency>('weekly');
  const [cashText, setCashText] = useState('1500');
  const [upiText, setUpiText] = useState('4500');
  const [billTitle, setBillTitle] = useState('Room Rent');
  const [billAmountText, setBillAmountText] = useState('5500');
  const [billDaysText, setBillDaysText] = useState('10');

  const handleSelectLanguage = async (next: LanguageCode) => {
    setLang(next);
    await setLanguage(next);
  };

  const handleUseDemoPhone = () => {
    setError(null);
    setPhone(DEMO_PHONE);
    if (!name.trim()) {
      setName(lang === 'kn' ? 'ರಮೇಶ್' : 'Ramesh');
    }
  };

  const handleSendOtp = async () => {
    setError(null);
    if (!name.trim()) {
      setError(t('onboarding.invalidName'));
      return;
    }
    try {
      const auth = getAuthProvider();
      const res = await auth.sendOtp(phone);
      setVerificationId(res.verificationId);
    } catch {
      setError(t('onboarding.invalidPhone'));
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    if (!verificationId) return;
    try {
      const auth = getAuthProvider();
      await auth.verifyOtp(verificationId, otp, phone);
      setStep(3);
    } catch {
      setError(t('onboarding.invalidOtp'));
    }
  };

  const handleFinish = async () => {
    const cashPaise = parseRupeeInputToPaise(cashText) ?? 0;
    const digitalPaise = parseRupeeInputToPaise(upiText) ?? 0;
    const billAmountPaise = parseRupeeInputToPaise(billAmountText) ?? 0;
    const dueDays = Math.max(1, Number.parseInt(billDaysText, 10) || 10);

    const dueDt = new Date();
    dueDt.setDate(dueDt.getDate() + dueDays);
    const dueDate = `${dueDt.getFullYear()}-${String(dueDt.getMonth() + 1).padStart(2, '0')}-${String(dueDt.getDate()).padStart(2, '0')}`;

    await completeOnboarding({
      name: name.trim(),
      phone: phone.replace(/\D/g, '') || DEMO_PHONE,
      occupation,
      payoutFrequency,
      language: lang,
      cashPaise,
      digitalPaise,
      firstBill:
        billTitle.trim() && billAmountPaise > 0
          ? { title: billTitle.trim(), amountPaise: billAmountPaise, dueDate }
          : null,
    });
    router.replace('/(tabs)' as never);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Step indicator */}
          <View style={styles.progressRow}>
            {[1, 2, 3, 4].map((s) => (
              <View
                key={s}
                style={[styles.progressDot, s <= step && styles.progressDotActive]}
              />
            ))}
          </View>

          {step === 1 && (
            <View style={styles.card}>
              <Image
                source={require('@/assets/images/logo.png')}
                style={styles.brandLogo}
                accessibilityLabel={t('app.name')}
              />
              <Text style={[styles.brandName, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {t('app.name')}
              </Text>
              <Text style={[styles.heading, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {t('onboarding.chooseLanguage')}
              </Text>
              <Text style={[styles.sub, { fontFamily: getFontFamily(lang, 'regular') }]}>
                {t('onboarding.chooseLanguageSub')}
              </Text>

              <Pressable
                onPress={() => void handleSelectLanguage('kn')}
                style={[styles.langCard, lang === 'kn' && styles.langCardSelected]}
                accessibilityRole="button"
              >
                <Text style={[styles.langTitle, { fontFamily: typography.fontKannadaBold }]}>
                  ಕನ್ನಡ (Kannada)
                </Text>
                <Text style={styles.langSub}>ನನ್ನ ದಿನದ ಲೆಕ್ಕ • ಧ್ವನಿ ದಾಖಲೆ</Text>
              </Pressable>

              <Pressable
                onPress={() => void handleSelectLanguage('en')}
                style={[styles.langCard, lang === 'en' && styles.langCardSelected]}
                accessibilityRole="button"
              >
                <Text style={[styles.langTitle, { fontFamily: typography.fontBold }]}>
                  English
                </Text>
                <Text style={styles.langSub}>Safe-to-Spend • Voice & SMS Ledger</Text>
              </Pressable>

              <Pressable
                style={styles.primaryBtn}
                onPress={() => setStep(2)}
                accessibilityRole="button"
              >
                <Text style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
                  {t('common.continue')}
                </Text>
                <MaterialCommunityIcons name="arrow-right" size={20} color={colors.onPrimary} />
              </Pressable>
            </View>
          )}

          {step === 2 && (
            <View style={styles.card}>
              <Image
                source={require('@/assets/images/logo.png')}
                style={styles.brandLogoSmall}
                accessibilityLabel={t('app.name')}
              />
              <Text style={[styles.heading, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {verificationId ? t('onboarding.otpTitle') : t('onboarding.phoneTitle')}
              </Text>
              <Text style={[styles.sub, { fontFamily: getFontFamily(lang, 'regular') }]}>
                {verificationId
                  ? t('onboarding.sentToPhone', { phone: phone.replace(/\D/g, '') })
                  : t('onboarding.phoneSub')}
              </Text>

              {!verificationId ? (
                <>
                  <Text style={[styles.label, { fontFamily: getFontFamily(lang, 'semibold') }]}>
                    {t('onboarding.nameLabel')}
                  </Text>
                  <TextInput
                    style={styles.input}
                    autoCapitalize="words"
                    placeholder={t('onboarding.namePlaceholder')}
                    placeholderTextColor={colors.textMuted}
                    value={name}
                    onChangeText={(val) => {
                      setName(val);
                      if (error) setError(null);
                    }}
                  />

                  <Text style={[styles.label, { fontFamily: getFontFamily(lang, 'semibold') }]}>
                    {t('onboarding.phoneLabel')}
                  </Text>
                  <View style={styles.phoneInputRow}>
                    <View style={styles.countryCodeBox}>
                      <Text style={styles.countryCodeText}>+91</Text>
                    </View>
                    <TextInput
                      style={[styles.input, styles.flex]}
                      keyboardType="phone-pad"
                      maxLength={10}
                      placeholder={t('onboarding.phonePlaceholder')}
                      placeholderTextColor={colors.textMuted}
                      value={phone}
                      onChangeText={(val) => {
                        setPhone(val.replace(/\D/g, ''));
                        if (error) setError(null);
                      }}
                    />
                  </View>

                  <Pressable
                    style={styles.demoChip}
                    onPress={handleUseDemoPhone}
                    accessibilityRole="button"
                  >
                    <MaterialCommunityIcons
                      name="account-check-outline"
                      size={18}
                      color={colors.primary}
                    />
                    <Text
                      style={[
                        styles.demoChipText,
                        { fontFamily: getFontFamily(lang, 'semibold') },
                      ]}
                    >
                      {t('onboarding.useDemoPhone')}
                    </Text>
                  </Pressable>

                  {error && <Text style={styles.errorText}>{error}</Text>}
                  <Pressable
                    style={styles.primaryBtn}
                    onPress={() => void handleSendOtp()}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}
                    >
                      {t('onboarding.sendOtp')}
                    </Text>
                    <MaterialCommunityIcons name="arrow-right" size={20} color={colors.onPrimary} />
                  </Pressable>
                </>
              ) : (
                <>
                  <View style={styles.demoOtpBox}>
                    <View style={styles.demoOtpInfo}>
                      <MaterialCommunityIcons
                        name="shield-key-outline"
                        size={20}
                        color={colors.primary}
                      />
                      <Text
                        style={[
                          styles.demoOtpText,
                          { fontFamily: getFontFamily(lang, 'bold') },
                        ]}
                      >
                        {t('onboarding.demoOtpBanner')}
                      </Text>
                    </View>
                    <Pressable
                      style={styles.autofillPill}
                      onPress={() => {
                        setOtp(DEMO_OTP);
                        setError(null);
                      }}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          styles.autofillText,
                          { fontFamily: getFontFamily(lang, 'bold') },
                        ]}
                      >
                        {t('onboarding.autofillOtp')}
                      </Text>
                    </Pressable>
                  </View>

                  <TextInput
                    style={[styles.input, styles.otpInput]}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder={t('onboarding.otpPlaceholder')}
                    placeholderTextColor={colors.textMuted}
                    value={otp}
                    onChangeText={(val) => {
                      setOtp(val.replace(/\D/g, ''));
                      if (error) setError(null);
                    }}
                  />
                  {error && <Text style={styles.errorText}>{error}</Text>}
                  <Pressable
                    style={styles.primaryBtn}
                    onPress={() => void handleVerifyOtp()}
                    accessibilityRole="button"
                  >
                    <MaterialCommunityIcons
                      name="check-circle-outline"
                      size={20}
                      color={colors.onPrimary}
                    />
                    <Text
                      style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}
                    >
                      {t('onboarding.verifyOtp')}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.secondaryBtn}
                    onPress={() => {
                      setVerificationId(null);
                      setOtp('');
                      setError(null);
                    }}
                  >
                    <Text style={styles.secondaryBtnText}>{t('onboarding.changeNumber')}</Text>
                  </Pressable>
                </>
              )}

              {!verificationId && (
                <Pressable style={styles.secondaryBtn} onPress={() => setStep(1)}>
                  <Text style={styles.secondaryBtnText}>{t('common.back')}</Text>
                </Pressable>
              )}
            </View>
          )}

          {step === 3 && (
            <View style={styles.card}>
              <Text style={[styles.heading, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {t('onboarding.profileTitle')}
              </Text>
              <Text style={[styles.label, { fontFamily: getFontFamily(lang, 'semibold') }]}>
                {t('onboarding.occupationLabel')}
              </Text>
              <View style={styles.chipWrap}>
                {OCCUPATIONS.map((occ) => {
                  const selected = occupation === occ.id;
                  return (
                    <Pressable
                      key={occ.id}
                      onPress={() => setOccupation(occ.id)}
                      style={[styles.choiceChip, selected && styles.choiceChipSelected]}
                    >
                      <MaterialCommunityIcons
                        name={occ.icon as never}
                        size={20}
                        color={selected ? colors.onPrimary : colors.primary}
                      />
                      <Text
                        style={[
                          styles.choiceChipText,
                          selected && styles.choiceChipTextSelected,
                          { fontFamily: getFontFamily(lang, 'semibold') },
                        ]}
                      >
                        {t(`onboarding.occupations.${occ.id}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.label, { fontFamily: getFontFamily(lang, 'semibold') }]}>
                {t('onboarding.payoutLabel')}
              </Text>
              <View style={styles.chipWrap}>
                {PAYOUTS.map((p) => {
                  const selected = payoutFrequency === p;
                  return (
                    <Pressable
                      key={p}
                      onPress={() => setPayoutFrequency(p)}
                      style={[styles.choiceChip, selected && styles.choiceChipSelected]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          selected && styles.choiceChipTextSelected,
                          { fontFamily: getFontFamily(lang, 'semibold') },
                        ]}
                      >
                        {t(`onboarding.payouts.${p}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable style={styles.primaryBtn} onPress={() => setStep(4)}>
                <Text style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
                  {t('common.continue')}
                </Text>
              </Pressable>
            </View>
          )}

          {step === 4 && (
            <View style={styles.card}>
              <Text style={[styles.heading, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {t('onboarding.baselineTitle')}
              </Text>
              <Text style={[styles.sub, { fontFamily: getFontFamily(lang, 'regular') }]}>
                {t('onboarding.baselineSub')}
              </Text>

              <Text style={styles.label}>{t('onboarding.cashInHand')}</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={cashText}
                onChangeText={setCashText}
                placeholder="0"
              />

              <Text style={styles.label}>{t('onboarding.upiBalance')}</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={upiText}
                onChangeText={setUpiText}
                placeholder="0"
              />

              <Text style={[styles.label, { marginTop: spacing.md }]}>
                {t('onboarding.firstBillTitle')}
              </Text>
              <TextInput
                style={styles.input}
                value={billTitle}
                onChangeText={setBillTitle}
                placeholder={t('onboarding.billNamePlaceholder')}
              />
              <View style={styles.rowInputs}>
                <TextInput
                  style={[styles.input, styles.flex]}
                  keyboardType="numeric"
                  value={billAmountText}
                  onChangeText={setBillAmountText}
                  placeholder={t('onboarding.billAmountPlaceholder')}
                />
                <TextInput
                  style={[styles.input, { width: 100 }]}
                  keyboardType="numeric"
                  value={billDaysText}
                  onChangeText={setBillDaysText}
                  placeholder="10d"
                />
              </View>

              <Pressable
                style={styles.primaryBtn}
                onPress={() => void handleFinish()}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="check-circle" size={20} color={colors.onPrimary} />
                <Text style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
                  {t('onboarding.finishSetup')}
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { padding: spacing.xl, gap: spacing.lg },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  progressDot: {
    height: 6,
    width: 36,
    borderRadius: radii.full,
    backgroundColor: colors.border,
  },
  progressDotActive: {
    backgroundColor: colors.primary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  brandLogo: {
    width: 84,
    height: 84,
    borderRadius: 20,
    alignSelf: 'center',
  },
  brandLogoSmall: {
    width: 60,
    height: 60,
    borderRadius: 14,
    alignSelf: 'center',
  },
  brandName: {
    fontSize: typography.sizes.lg,
    color: colors.primary,
    textAlign: 'center',
    marginTop: -spacing.xs,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  countryCodeBox: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryCodeText: {
    fontSize: typography.sizes.md,
    fontFamily: typography.fontBold,
    color: colors.textPrimary,
  },
  demoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.md,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.md,
  },
  demoChipText: {
    fontSize: typography.sizes.sm,
    color: colors.primary,
  },
  demoOtpBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  demoOtpInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  demoOtpText: {
    fontSize: typography.sizes.sm,
    color: colors.primary,
  },
  autofillPill: {
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    minHeight: 36,
    justifyContent: 'center',
  },
  autofillText: {
    fontSize: typography.sizes.xs,
    color: colors.onPrimary,
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 8,
    fontSize: typography.sizes.xl,
  },
  heading: {
    fontSize: typography.sizes.xl,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  sub: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  langCard: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    minHeight: 72,
    justifyContent: 'center',
  },
  langCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  langTitle: {
    fontSize: typography.sizes.lg,
    color: colors.textPrimary,
  },
  langSub: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  label: {
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
    fontFamily: typography.fontSemiBold,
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
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: colors.surface,
  },
  choiceChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  choiceChipText: {
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
  },
  choiceChipTextSelected: {
    color: colors.onPrimary,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    minHeight: 54,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.sm,
  },
  primaryBtnText: {
    fontSize: typography.sizes.md,
    color: colors.onPrimary,
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
  },
  secondaryBtnText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontSemiBold,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontSemiBold,
  },
});
