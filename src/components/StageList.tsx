import { StyleSheet, View } from 'react-native';
import type { Stage } from '@/api/projects';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CheckIcon } from '@/icons';
import { box, colors, space } from '@/theme';

export function StageList({ stages }: { stages: Stage[] }) {
  return (
    <View style={box}>
      {stages.map(({ id, name, state }, i) => (
        <View key={id} style={[styles.row, i > 0 && styles.line]}>
          <View style={[styles.mark, styles[state]]}>{state === 'done' && <CheckIcon size={16} color={colors.white} weight="bold" />}</View>
          <Text size={state === 'now' ? 'strong' : 'body'} style={{ flex: 1 }}>
            {name}
          </Text>
          <Text size="small" color={colors.muted}>
            {text.projectPage.state[state]}
          </Text>
        </View>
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
