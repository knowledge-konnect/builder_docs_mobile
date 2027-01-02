import { Pressable, StyleSheet, View } from 'react-native';
import { type BusinessModel, businessModels } from '@/businessModels';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CheckCircleIcon } from '@/icons';
import { colors, space } from '@/theme';

type Props = { titles: Record<BusinessModel, string>; notes: Record<BusinessModel, string>; value: BusinessModel[]; used?: BusinessModel[]; onChange: (value: BusinessModel[]) => void; problem?: string };

// What the company does, one or more. used has projects already, so it stays on.
export function WorkChoices({ titles, notes, value, used = [], onChange, problem }: Props) {
  return (
    <View>
      {businessModels.map((one, i) => {
        const on = value.includes(one);
        const locked = on && used.includes(one);
        return (
          <Pressable
            key={one}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on, disabled: locked }}
            disabled={locked}
            onPress={() => onChange(on ? value.filter((model) => model !== one) : [...value, one])}
            style={({ pressed }) => [styles.row, i > 0 && styles.line, pressed && { backgroundColor: colors.soft }]}
          >
            <View style={{ flex: 1 }}>
              <Text size="strong">{titles[one]}</Text>
              <Text size="small" color={colors.muted}>
                {locked ? text.settings.inUse : notes[one]}
              </Text>
            </View>
            {on ? <CheckCircleIcon size={28} color={locked ? colors.muted : colors.primary} weight="fill" /> : <View style={styles.off} />}
          </Pressable>
        );
      })}
      {problem && (
        <Text color={colors.red} style={{ padding: 16 }}>
          {problem}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  line: { borderTopWidth: 1, borderColor: colors.line },
  off: { width: 24, height: 24, margin: 2, borderWidth: 2, borderColor: colors.fieldBorder, borderRadius: 12 },
});
