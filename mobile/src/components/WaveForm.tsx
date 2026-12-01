import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii } from '../theme';

const BAR_COUNT = 9;

function WaveBar({ index, active }: { index: number; active: boolean }) {
  const height = useSharedValue(10);

  useEffect(() => {
    if (active) {
      const peak = 18 + ((index * 13) % 28);
      height.value = withDelay(
        index * 60,
        withRepeat(
          withSequence(
            withTiming(peak, { duration: 240, easing: Easing.inOut(Easing.ease) }),
            withTiming(8, { duration: 240, easing: Easing.inOut(Easing.ease) }),
          ),
          -1,
          true,
        ),
      );
    } else {
      height.value = withTiming(8, { duration: 180 });
    }
  }, [active, height, index]);

  const animStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <Animated.View
      style={[
        styles.bar,
        { backgroundColor: active ? colors.primary : colors.border },
        animStyle,
      ]}
    />
  );
}

export function WaveForm({ active }: { active: boolean }) {
  return (
    <View style={styles.container} accessibilityLabel="Audio waveform">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <WaveBar key={i} index={i} active={active} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    gap: 6,
  },
  bar: {
    width: 6,
    borderRadius: radii.full,
  },
});
