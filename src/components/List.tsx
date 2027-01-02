import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type BadgeTone, IconBadge } from '@/components/IconBadge';
import { Text } from '@/components/Text';
import { CaretRightIcon, type Icon } from '@/icons';
import { box, colors, fonts, lift, radius, space } from '@/theme';

export type Row = { key: string; title: string; note?: string; noteColor?: string; icon?: Icon; tone?: BadgeTone; bold?: boolean; right?: ReactNode; onPress?: () => void; heading?: boolean };

// Rows in one white box. A row that opens something has an arrow, unless it has something on the right.
// For a list that can become long, use ListScreen.
export function List({ rows }: { rows: Row[] }) {
  return (
    <View style={{ borderRadius: radius.l, boxShadow: lift.card }}>
      {rows.map((row, i) => (
        <ListRow key={row.key} row={row} first={i === 0} last={i === rows.length - 1} />
      ))}
    </View>
  );
}

// One row, with its part of the box around the list
export function ListRow({ row: { onPress, heading, ...row }, first, last }: { row: Row; first: boolean; last: boolean }) {
  if (heading) {
    return (
      <View style={[styles.heading, first && { paddingTop: 0 }]}>
        <Text size="strong" accessibilityRole="header" style={{ flex: 1 }}>
          {row.title}
        </Text>
        {row.right}
      </View>
    );
  }
  const look = [styles.row, first ? styles.first : styles.line, last && styles.last];
  // Without onPress it is not a button, so a button on the right works
  if (!onPress) {
    return (
      <View style={look}>
        {!first && <View style={[styles.inset, row.icon && { left: 70 }]} />}
        <Words {...row} />
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [look, pressed && { backgroundColor: colors.soft }]}>
      {!first && <View style={[styles.inset, row.icon && { left: 70 }]} />}
      <Words {...row} right={row.right ?? <CaretRightIcon size={18} color={colors.dot} />} />
    </Pressable>
  );
}

function Words({ title, note, noteColor, icon, tone, bold, right }: Omit<Row, 'key' | 'onPress'>) {
  return (
    <>
      {icon && <IconBadge icon={icon} tone={tone} bold={bold} />}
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
  heading: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingTop: space.xl, paddingBottom: 10, paddingHorizontal: space.xs },
  row: { ...box, borderRadius: 0, borderTopWidth: 0, borderBottomWidth: 0, minHeight: 66, boxShadow: 'none', flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  first: { borderTopWidth: 1, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l },
  line: {},
  inset: { position: 'absolute', top: 0, left: 16, right: 16, height: 1, backgroundColor: colors.line },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: radius.l, borderBottomRightRadius: radius.l },
});
