import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { formatINR, parseBankSms, ParsedSmsTransaction } from '@/src/core';
import { SAMPLE_BANK_SMS_LIST } from '@/src/services/smsInbox';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, getFontFamily, MIN_TOUCH_TARGET, radii, spacing, typography } from '@/src/theme';

export default function SmsModalScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const lang = i18n.language;

  const smsConsent = useFinanceStore((s) => s.settings.smsConsent);
  const updateSettings = useFinanceStore((s) => s.updateSettings);
  const addTransaction = useFinanceStore((s) => s.addTransaction);

  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState<ParsedSmsTransaction | null>(null);
  const [attempted, setAttempted] = useState(false);

  const handleParse = (text = rawText) => {
    setAttempted(true);
    setParsed(parseBankSms(text));
  };

  const handleConfirmSave = async () => {
    if (!parsed) return;
    await addTransaction({
      type: parsed.type,
      amountPaise: parsed.amountPaise,
      category: parsed.category,
      paymentMode: parsed.paymentMode,
      note: `${parsed.bankOrApp}: ${parsed.merchantOrSender}`,
      source: 'sms',
    });
    router.back();
  };

  if (smsConsent === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.consentBox}>
          <View style={styles.iconBadge}>
            <MaterialCommunityIcons name="message-text-lock-outline" size={38} color={colors.primary} />
          </View>
          <Text style={[styles.heading, { fontFamily: getFontFamily(lang, 'bold') }]}>
            {t('sms.consentTitle')}
          </Text>
          <Text style={[styles.consentBody, { fontFamily: getFontFamily(lang, 'regular') }]}>
            {t('sms.consentBody')}
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => void updateSettings({ smsConsent: 1 })}
          >
            <Text style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('sms.acceptConsent')}
            </Text>
          </Pressable>
          <Pressable style={styles.cancelBtn} onPress={() => router.back()}>
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={[styles.heading, { fontFamily: getFontFamily(lang, 'bold') }]}>
            {t('sms.title')}
          </Text>
          <Pressable onPress={() => router.back()} style={styles.closeBtn}>
            <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <Text style={[styles.label, { fontFamily: getFontFamily(lang, 'semibold') }]}>
          {t('sms.pasteLabel')}
        </Text>
        <TextInput
          style={styles.textarea}
          multiline
          numberOfLines={4}
          placeholder={t('sms.pastePlaceholder')}
          placeholderTextColor={colors.textMuted}
          value={rawText}
          onChangeText={setRawText}
        />

        <View style={styles.btnRow}>
          <Pressable style={styles.primaryBtn} onPress={() => handleParse()}>
            <MaterialCommunityIcons name="magnify" size={20} color={colors.onPrimary} />
            <Text style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
              {t('sms.parseBtn')}
            </Text>
          </Pressable>
        </View>

        {/* Sample Indian bank/UPI SMS chips */}
        <View style={styles.samplesCard}>
          <Text style={[styles.label, { fontFamily: getFontFamily(lang, 'semibold') }]}>
            {t('sms.sampleSms')}
          </Text>
          {SAMPLE_BANK_SMS_LIST.map((msg) => (
            <Pressable
              key={msg.id}
              style={styles.sampleRow}
              onPress={() => {
                setRawText(msg.body);
                handleParse(msg.body);
              }}
            >
              <Text style={styles.sampleSender}>{msg.sender}</Text>
              <Text style={styles.sampleBody} numberOfLines={2}>
                {msg.body}
              </Text>
            </Pressable>
          ))}
        </View>

        {attempted && !parsed && (
          <View style={styles.warnBox}>
            <Text style={[styles.warnText, { fontFamily: getFontFamily(lang, 'medium') }]}>
              {t('sms.noMatch')}
            </Text>
          </View>
        )}

        {parsed && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.bankTag}>{parsed.bankOrApp}</Text>
              <Text
                style={[
                  styles.resultAmt,
                  { color: parsed.type === 'income' ? colors.success : colors.danger },
                ]}
              >
                {formatINR(parsed.type === 'income' ? parsed.amountPaise : -parsed.amountPaise, {
                  showSign: true,
                })}
              </Text>
            </View>
            <Text style={styles.resultMeta}>
              {t(`categories.${parsed.category}`)} • {parsed.merchantOrSender} •{' '}
              {parsed.paymentMode.toUpperCase()}
            </Text>
            <Pressable style={styles.confirmBtn} onPress={() => void handleConfirmSave()}>
              <MaterialCommunityIcons name="check-circle" size={20} color={colors.onSuccess} />
              <Text style={[styles.primaryBtnText, { fontFamily: getFontFamily(lang, 'bold') }]}>
                {t('sms.confirmSave')}
              </Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.devNote}>{t('sms.devBuildNote')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: typography.sizes.xl, color: colors.textPrimary },
  closeBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentBox: { flex: 1, padding: spacing.xxl, justifyContent: 'center', gap: spacing.lg },
  iconBadge: {
    width: 72,
    height: 72,
    borderRadius: radii.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  consentBody: { fontSize: typography.sizes.md, color: colors.textSecondary, lineHeight: 24, textAlign: 'center' },
  label: { fontSize: typography.sizes.sm, color: colors.textPrimary },
  textarea: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  btnRow: { flexDirection: 'row' },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    minHeight: 50,
    borderRadius: radii.md,
  },
  primaryBtnText: { fontSize: typography.sizes.md, color: colors.onPrimary },
  cancelBtn: { alignItems: 'center', justifyContent: 'center', minHeight: MIN_TOUCH_TARGET },
  cancelText: { color: colors.textSecondary, fontFamily: typography.fontSemiBold },
  samplesCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  sampleRow: {
    backgroundColor: colors.background,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  sampleSender: { fontSize: typography.sizes.xs, fontFamily: typography.fontBold, color: colors.primary },
  sampleBody: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  warnBox: {
    backgroundColor: colors.amberLight,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  warnText: { color: colors.amber, fontSize: typography.sizes.sm },
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.success,
    gap: spacing.sm,
  },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bankTag: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontFamily: typography.fontBold,
    fontSize: typography.sizes.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  resultAmt: { fontSize: typography.sizes.xl, fontFamily: typography.fontBold },
  resultMeta: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.success,
    minHeight: 50,
    borderRadius: radii.md,
    marginTop: spacing.xs,
  },
  devNote: { fontSize: typography.sizes.xs, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
});
