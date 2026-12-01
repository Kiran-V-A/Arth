import React from 'react';
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '@/src/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'ArthSaathi' }} />
      <View style={styles.container}>
        <Text style={styles.title}>Page not found</Text>
        <Link href="/(tabs)" style={styles.link}>
          <Text style={styles.linkText}>Go to Home</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.fontBold,
    color: colors.textPrimary,
  },
  link: { marginTop: 16, paddingVertical: 12 },
  linkText: {
    fontSize: typography.sizes.md,
    fontFamily: typography.fontSemiBold,
    color: colors.primary,
  },
});
