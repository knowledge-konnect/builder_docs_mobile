import { Pressable, StyleSheet, View } from 'react-native';
import type { Stage } from '@/api/projects';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CaretRightIcon, CheckIcon } from '@/icons';
import { box, colors, space } from '@/theme';

export function StageList({ stages, onPress }: { stages: Stage[]; onPress?: (id: string) => void }) {
  return (
    <View style={[box, { overflow: 'hidden' }]}>
      {stages.map(({ id, name, state }, i) => (
        <Pressable key={id} accessibilityRole="button" disabled={!onPress} onPress={() => onPress?.(id)} style={({ pressed }) => [styles.row, i > 0 && styles.line, pressed && { backgroundColor: colors.soft }]}>
          <View style={[styles.mark, state === 'hold' || state === 'skip' ? styles.next : styles[state]]}>{state === 'done' && <CheckIcon size={16} color={colors.white} weight="bold" />}</View>
          <Text size={state === 'now' ? 'strong' : 'body'} style={{ flex: 1 }}>
            {name}
          </Text>
          <Text size="small" color={colors.muted}>
            {text.projectPage.state[state]}
          </Text>
          {onPress && <CaretRightIcon size={18} color={colors.muted} />}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16 },
  line: { borderTopWidth: 1, borderColor: colors.line },
  mark: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: colors.green },
  now: { borderWidth: 7, borderColor: colors.primary },
  next: { borderWidth: 2, borderColor: colors.dot },
});
