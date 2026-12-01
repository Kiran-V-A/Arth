import React, { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  NotoSansKannada_400Regular,
  NotoSansKannada_600SemiBold,
  NotoSansKannada_700Bold,
} from '@expo-google-fonts/noto-sans-kannada';
import '../src/i18n';
import { runSyncQueue, subscribeAutoSync } from '../src/services/sync';
import { useFinanceStore } from '../src/store/useFinanceStore';
import { colors } from '../src/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();

  const ready = useFinanceStore((s) => s.ready);
  const onboardingDone = useFinanceStore((s) => s.settings.onboardingDone);
  const isLocked = useFinanceStore((s) => s.isLocked);
  const hydrate = useFinanceStore((s) => s.hydrate);
  const setLocked = useFinanceStore((s) => s.setLocked);

  const [fontsLoaded] = useFonts({
    Nunito_400Regular: require('../assets/fonts/Nunito-Regular.ttf'),
    Nunito_500Medium: require('../assets/fonts/Nunito-Medium.ttf'),
    Nunito_600SemiBold: require('../assets/fonts/Nunito-SemiBold.ttf'),
    Nunito_700Bold: require('../assets/fonts/Nunito-Bold.ttf'),
    NotoSansKannada_400Regular,
    NotoSansKannada_600SemiBold,
    NotoSansKannada_700Bold,
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (fontsLoaded && ready) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, ready]);

  // Re-lock on background + trigger sync queue on foreground & NetInfo reconnect
  useEffect(() => {
    const unsubNet = subscribeAutoSync();
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'background') {
        setLocked();
      } else if (nextState === 'active') {
        void runSyncQueue();
      }
    });
    return () => {
      unsubNet();
      sub.remove();
    };
  }, [setLocked]);

  // Route guard: onboarding vs lock vs tabs
  useEffect(() => {
    if (!fontsLoaded || !ready) return;
    const firstSegment = segments[0] as string | undefined;
    const inOnboarding = firstSegment === '(onboarding)';
    const inLock = firstSegment === 'lock';

    if (onboardingDone === 0 && !inOnboarding) {
      router.replace('/(onboarding)' as never);
    } else if (onboardingDone === 1 && isLocked && !inLock) {
      router.replace('/lock' as never);
    } else if (onboardingDone === 1 && !isLocked && (inOnboarding || inLock)) {
      router.replace('/(tabs)' as never);
    }
  }, [fontsLoaded, ready, onboardingDone, isLocked, segments, router]);

  if (!fontsLoaded || !ready) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="voice-modal"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="sms-modal"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="settings" />
      <Stack.Screen name="lock" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
