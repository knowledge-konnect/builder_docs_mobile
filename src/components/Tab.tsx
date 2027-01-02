import { type Href, router, usePathname } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import type { Icon } from '@/icons';
import { colors, fonts, space } from '@/theme';

// The line of tabs at the bottom
export function TabRow({ children }: PropsWithChildren) {
  return (
    <SafeAreaView edges={['bottom']} style={styles.bar}>
      {children}
    </SafeAreaView>
  );
}

export function Tab({ href, title, icon: Icon }: { href: Href; title: string; icon: Icon }) {
  const on = usePathname() === href;
  const color = on ? colors.primaryText : colors.muted;
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => router.navigate(href)} style={styles.tab}>
      {/* a new view each time, because Android can forget the round corners when only the colour changes */}
      <View key={String(on)} style={[styles.pill, on && { backgroundColor: colors.soft }]}>
        <Icon size={24} color={color} weight={on ? 'duotone' : 'regular'} duotoneColor={colors.lightGold} duotoneOpacity={0.6} />
      </View>
      <Text size="small" color={color} maxFontSizeMultiplier={1.2} style={on && { fontFamily: fonts.bold }}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xs, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -24, boxShadow: '0 -1px 0 rgba(30, 42, 50, 0.05), 0 -8px 24px rgba(30, 42, 50, 0.06)', backgroundColor: colors.card },
  pill: { width: 60, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tab: { flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
