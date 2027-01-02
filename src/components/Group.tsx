import { Children, createContext, type PropsWithChildren, useContext, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { CaretDownIcon } from '@/icons';
import { box, colors, space } from '@/theme';

const Inside = createContext(false);

// A field inside a Group is one row: a small name on top, and no box of its own
export const useInGroup = () => useContext(Inside);
// For a sheet that opens from a field in a group
export const OutOfGroup = ({ children }: PropsWithChildren) => <Inside.Provider value={false}>{children}</Inside.Provider>;

// The fields of a form, joined in one white box
export function Group({ children }: PropsWithChildren) {
  return (
    <Inside.Provider value={true}>
      <View style={[box, { overflow: 'hidden' }]}>
        <Rows>{children}</Rows>
      </View>
    </Inside.Provider>
  );
}

const Rows = ({ children, all = false }: PropsWithChildren<{ all?: boolean }>) =>
  Children.toArray(children).map((child, i) => (
    <View key={i} style={(all || i > 0) && styles.line}>
      {child}
    </View>
  ));

// Fields that are not always needed. Closed, it shows what is inside. With a mistake inside it stays open.
export function Fold({ title, shows, open: openAtFirst = false, wrong = false, children }: PropsWithChildren<{ title: string; shows?: string; open?: boolean; wrong?: boolean }>) {
  const [opened, setOpen] = useState(openAtFirst);
  const open = opened || wrong;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={shows ? `${title}: ${shows}` : title} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={({ pressed }) => [styles.top, pressed && { backgroundColor: colors.soft }]}>
        <Text size="strong" color={wrong ? colors.red : colors.text}>
          {title}
        </Text>
        <Text size="small" color={colors.muted} numberOfLines={1} style={styles.shows}>
          {open ? '' : shows}
        </Text>
        <CaretDownIcon size={20} color={colors.muted} style={open && { transform: [{ rotate: '180deg' }] }} />
      </Pressable>
      {open && (
        <View style={styles.inside}>
          <Rows all>{children}</Rows>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { borderTopWidth: 1, borderColor: colors.line },
  top: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  shows: { flex: 1, textAlign: 'right' },
  inside: { backgroundColor: colors.page },
});

// The look of one row in a Group, for the fields
export const inGroup = StyleSheet.create({
  name: { position: 'absolute', top: 8, left: 16, right: 16, pointerEvents: 'none' },
  input: { minHeight: 62, paddingTop: 30, paddingBottom: 8, paddingHorizontal: 16 },
  row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: 16, paddingVertical: 8 },
  focused: { backgroundColor: colors.page, boxShadow: `inset 3px 0 0 ${colors.lightGold}` },
  error: { paddingHorizontal: 16, paddingBottom: space.s },
  padded: { paddingHorizontal: 16, paddingVertical: 10 },
});
