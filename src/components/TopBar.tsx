import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackButton } from '@/components/BackButton';
import { Text } from '@/components/Text';
import { colors, space } from '@/theme';

// The same navy top on every screen. A tab has no back button. right is one more button, like edit.
export function TopBar({ title, note, tab = false, right }: { title: string; note?: string; tab?: boolean; right?: ReactNode }) {
  return (
    <View style={[styles.bar, tab && { paddingLeft: space.l }]}>
      {!tab && <BackButton />}
      <View style={{ flex: 1 }}>
        <Text size="heading" color={colors.white} accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
        {note && (
          <Text size="small" color={colors.onNavy} numberOfLines={1}>
            {note}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingRight: space.l, paddingVertical: space.s, backgroundColor: colors.navy },
});
