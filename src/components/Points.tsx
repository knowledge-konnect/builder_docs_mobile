import { Pressable, StyleSheet, View } from 'react-native';
import { Field } from '@/components/Field';
import { Text } from '@/components/Text';
import { PlusIcon } from '@/icons';
import { colors, space } from '@/theme';

// Short points, one on each line. A tap on a usual one below adds it. For inside a Fold.
export function Points({ label, hint, value, usual, onChange }: { label: string; hint: string; value: string; usual: readonly string[]; onChange: (value: string) => void }) {
  const now = new Set(value.split('\n').map((one) => one.trim()));
  const left = usual.filter((one) => !now.has(one));
  return (
    <View>
      <Field label={label} hint={hint} value={value} onChangeText={onChange} multiline scrollEnabled={false} />
      {left.length > 0 && <Chips titles={left} onPress={(one) => onChange([value.trimEnd(), one].filter(Boolean).join('\n'))} />}
    </View>
  );
}

// Words to tap, to type less
export const Chips = ({ titles, onPress }: { titles: readonly string[]; onPress: (title: string) => void }) => (
  <View style={styles.chips}>
    {titles.map((one) => (
      <Pressable key={one} accessibilityRole="button" onPress={() => onPress(one)} style={({ pressed }) => [styles.chip, pressed && { backgroundColor: colors.soft }]}>
        <PlusIcon size={14} color={colors.primaryText} weight="bold" />
        <Text size="small">{one}</Text>
      </Pressable>
    ))}
  </View>
);

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingHorizontal: 16, paddingBottom: 16 },
  chip: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.m, borderWidth: 1, borderColor: colors.border, borderRadius: 22, backgroundColor: colors.card },
});
