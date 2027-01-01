import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CheckCircleIcon } from '@/icons';
import { isStill } from '@/motion';
import { colors, radius, space } from '@/theme';
import { onToast } from '@/toast';

export function Toast() {
  const [toast, setToast] = useState<string>();
  const [shown] = useState(() => new Animated.Value(0));
  const { bottom } = useSafeAreaInsets();

  useEffect(() => onToast(setToast), []);
  useEffect(() => {
    if (!toast) return;
    shown.setValue(isStill() ? 1 : 0);
    Animated.spring(shown, { toValue: 1, speed: 18, bounciness: 7, useNativeDriver: true }).start();
    const timer = setTimeout(() => setToast(undefined), 3000);
    return () => clearTimeout(timer);
  }, [toast, shown]);

  if (!toast) return null;
  return (
    <Animated.View accessibilityLiveRegion="polite" pointerEvents="none" style={[styles.toast, { bottom: bottom + 88, opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
      {toast === text.saved && <CheckCircleIcon size={24} color={colors.lightGold} weight="fill" />}
      <Text size="strong" color={colors.white} style={{ flex: 1 }}>
        {toast}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: space.l, right: space.l, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s, borderRadius: radius.m, backgroundColor: colors.text },
});
