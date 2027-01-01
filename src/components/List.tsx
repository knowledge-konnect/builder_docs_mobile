import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { IconBadge } from '@/components/IconBadge';
import { Text } from '@/components/Text';
import { CaretRightIcon, type Icon } from '@/icons';
import { box, colors, fonts, space } from '@/theme';

export type Row = { key: string; title: string; note?: string; noteColor?: string; icon?: Icon; right?: ReactNode; onPress?: () => void };

// Rows in one white box. A row that opens something has an arrow, unless it has something on the right.
export function List({ rows }: { rows: Row[] }) {
  return (
    <View style={styles.list}>
      {rows.map(({ key, onPress, ...row }, i) => {
        const line = i > 0 && styles.line;
        // Without onPress it is not a button, so a button on the right works
        if (!onPress) {
          return (
            <View key={key} style={[styles.row, line]}>
              <Words {...row} />
            </View>
          );
        }
        return (
          <Pressable key={key} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, line, pressed && { backgroundColor: colors.soft }]}>
            <Words {...row} right={row.right ?? <CaretRightIcon size={20} color={colors.muted} />} />
          </Pressable>
        );
      })}
    </View>
  );
}

function Words({ title, note, noteColor, icon, right }: Omit<Row, 'key' | 'onPress'>) {
  return (
    <>
      {icon && <IconBadge icon={icon} />}
      <View style={{ flex: 1 }}>
        <Text size="strong">{title}</Text>
        {note && (
          <Text size="small" color={noteColor ?? colors.muted} style={noteColor && { fontFamily: fonts.semibold }}>
            {note}
          </Text>
        )}
      </View>
      {right}
    </>
  );
}

const styles = StyleSheet.create({
  list: { ...box, overflow: 'hidden' },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  line: { borderTopWidth: 1, borderColor: colors.line },
});
