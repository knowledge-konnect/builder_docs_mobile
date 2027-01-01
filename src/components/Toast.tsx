import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CheckCircleIcon } from '@/icons';
import { colors, radius, space } from '@/theme';
import { onToast } from '@/toast';

export function Toast() {
  const [toast, setToast] = useState<string>();
  const { bottom } = useSafeAreaInsets();

  useEffect(() => onToast(setToast), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  
  return (
    <View accessibilityLiveRegion="polite" pointerEvents="none" style={[styles.toast, { bottom: bottom + 88 }]}>
      {toast === text.saved && <CheckCircleIcon size={24} color={colors.lightGold} weight="fill" />}
      <Text size="strong" color={colors.white} style={{ flex: 1 }}>
        {toast}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: space.l, right: space.l, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s, borderRadius: radius.m, backgroundColor: colors.text },
});
