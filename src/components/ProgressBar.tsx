import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { isStill } from '@/motion';
import { colors } from '@/theme';

// Fills up when it opens, and moves when the work does
export function ProgressBar({ percent, color = colors.primary }: { percent: number; color?: string }) {
  const end = Math.max(0, Math.min(100, percent));
  const [filled] = useState(() => new Animated.Value(isStill() ? end : 0));
  useEffect(() => {
    Animated.timing(filled, { toValue: end, duration: isStill() ? 0 : 600, useNativeDriver: false }).start(); // a width cannot use the native driver
  }, [filled, end]);
  return (
    <View style={{ height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.line }}>
      <Animated.View style={{ width: filled.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height: 6, borderRadius: 3, backgroundColor: color }} />
    </View>
  );
}
