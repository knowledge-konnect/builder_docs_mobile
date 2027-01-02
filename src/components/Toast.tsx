import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { CheckCircleIcon, WarningCircleIcon } from '@/icons';
import { isStill } from '@/motion';
import { colors, radius, space } from '@/theme';
import { type Message, onToast } from '@/toast';

// At the top, so it never covers the button at the bottom
export function Toast() {
  const [toast, setToast] = useState<Message>();
  const [shown] = useState(() => new Animated.Value(0));
  const { top } = useSafeAreaInsets();

  useEffect(() => onToast(setToast), []);
  useEffect(() => {
    if (!toast) return;
    shown.setValue(isStill() ? 1 : 0);
    Animated.spring(shown, { toValue: 1, speed: 18, bounciness: 7, useNativeDriver: true }).start();
    const timer = setTimeout(() => setToast(undefined), toast.problem ? 5000 : 3000);
    return () => clearTimeout(timer);
  }, [toast, shown]);

  if (!toast) return null;
  return (
    <Animated.View accessibilityLiveRegion={toast.problem ? 'assertive' : 'polite'} pointerEvents="none" style={[styles.toast, { top: top + space.s, opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] }]}>
      {toast.problem ? <WarningCircleIcon size={24} color={colors.red} weight="fill" /> : <CheckCircleIcon size={24} color={colors.green} weight="fill" />}
      <Text size="strong" style={{ flex: 1 }}>
        {toast.words}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: space.l, right: space.l, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s, borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, backgroundColor: colors.card, boxShadow: '0 6px 20px rgba(30, 42, 50, 0.25)' },
});
