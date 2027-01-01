import { type Href, router, usePathname } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet } from 'react-native';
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
      <Icon size={26} color={color} weight={on ? 'fill' : 'regular'} />
      <Text size="small" color={color} maxFontSizeMultiplier={1.2} style={on && { fontFamily: fonts.bold }}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xs, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  tab: { flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
