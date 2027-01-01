import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { space } from '@/theme';

// A heading with what belongs to it, and one link on the right
export function Section({ title, link, onLink, children }: PropsWithChildren<{ title: string; link?: string; onLink?: () => void }>) {
  return (
    <View style={{ gap: link ? 0 : space.s }}>
      <View style={styles.top}>
        <Text size="heading" accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </Text>
        {link && onLink && <Button title={link} kind="text" onPress={onLink} />}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ top: { flexDirection: 'row', alignItems: 'center', gap: space.m } });
