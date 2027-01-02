import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { inGroup, useInGroup } from '@/components/Group';
import { Text } from '@/components/Text';
import { isStill } from '@/motion';
import { colors, space } from '@/theme';

type Props<T> = { label?: string; options: readonly { value: T; title: string }[]; value?: T; onChange: (value: T) => void };

// Boxes of the same width: short words four in a row, longer ones two or three
function columnsFor(titles: string[]) {
  const longest = Math.max(...titles.map((title) => title.length));
  if (titles.length === 4) return longest <= 6 ? 4 : 2;
  if (titles.length > 4 && longest > 9) return 2;
  return Math.min(titles.length, 3);
}

// Pick one from a few
export function Choices<T extends string | number>({ label, options, value, onChange }: Props<T>) {
  const joined = useInGroup();
  const track = !joined && options.length <= 3;
  const width = `${100 / columnsFor(options.map((option) => option.title))}%` as const;
  return (
    <View style={[{ gap: space.s }, joined && inGroup.padded]}>
      {label && (joined ? <Text size="small" color={colors.muted}>{label}</Text> : <Text size="strong">{label}</Text>)}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.row, track && styles.track]}>
        {track && <Thumb at={options.findIndex((option) => option.value === value)} many={options.length} />}
        {options.map((option) => {
          const on = option.value === value;
          return (
            <View key={option.value} style={{ width, padding: track ? 0 : joined ? 3 : space.xs }}>
              <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(option.value)} style={[styles.option, joined && styles.low, track && styles.free, on && (track ? undefined : styles.on)]}>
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

// The dark part of a switch, which slides to the chosen side
function Thumb({ at, many }: { at: number; many: number }) {
  const [width, setWidth] = useState(0);
  const [place] = useState(() => new Animated.Value(at));
  useEffect(() => {
    if (isStill()) place.setValue(at);
    else Animated.spring(place, { toValue: at, speed: 22, bounciness: 4, useNativeDriver: true }).start();
  }, [place, at]);
  if (at < 0) return null;
  return (
    <View pointerEvents="none" onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.rail}>
      <Animated.View style={[styles.thumb, { width: `${100 / many}%`, transform: [{ translateX: Animated.multiply(place, width / many) }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', margin: -space.xs },
  option: { flexGrow: 1, minHeight: 50, paddingHorizontal: space.xs, paddingVertical: space.xs, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.card },
  track: { margin: 0, padding: 4, borderRadius: 18, backgroundColor: colors.line },
  rail: { position: 'absolute', top: 4, bottom: 4, left: 4, right: 4 },
  thumb: { height: '100%', borderRadius: 14, backgroundColor: colors.navy },
  free: { minHeight: 44, borderColor: 'transparent', backgroundColor: 'transparent' },
  low: { minHeight: 44, paddingHorizontal: 0 },
  on: { borderColor: colors.navy, backgroundColor: colors.navy },
});
