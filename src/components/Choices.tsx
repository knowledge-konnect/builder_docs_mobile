import { Pressable, StyleSheet, View } from 'react-native';
import { inGroup, useInGroup } from '@/components/Group';
import { Text } from '@/components/Text';
import { colors, radius, space } from '@/theme';

type Props<T> = { label?: string; options: readonly { value: T; title: string }[]; value?: T; onChange: (value: T) => void };

// Boxes of the same width: short words four in a row, longer ones two or three
function columnsFor(titles: string[]) {
  const longest = Math.max(...titles.map((title) => title.length));
  if (titles.length === 4) return longest <= 6 ? 4 : 2;
  return Math.min(titles.length, 3);
}

// Pick one from a few
export function Choices<T extends string | number>({ label, options, value, onChange }: Props<T>) {
  const joined = useInGroup();
  const width = `${100 / columnsFor(options.map((option) => option.title))}%` as const;
  return (
    <View style={[{ gap: space.s }, joined && inGroup.padded]}>
      {label && (joined ? <Text size="small" color={colors.muted}>{label}</Text> : <Text size="strong">{label}</Text>)}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
        {options.map((option) => {
          const on = option.value === value;
          return (
            <View key={option.value} style={{ width, padding: joined ? 3 : space.xs }}>
              <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(option.value)} style={[styles.option, joined && styles.low, on && styles.on]}>
                <Text size="strong" color={on ? colors.white : colors.text} {...(joined && { numberOfLines: 1, adjustsFontSizeToFit: true })} style={{ textAlign: 'center' }}>
                  {option.title}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', margin: -space.xs },
  option: { flexGrow: 1, minHeight: 50, paddingHorizontal: space.xs, paddingVertical: space.xs, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.m, backgroundColor: colors.card },
  low: { minHeight: 44, paddingHorizontal: 0 },
  on: { borderColor: colors.navy, backgroundColor: colors.navy },
});
