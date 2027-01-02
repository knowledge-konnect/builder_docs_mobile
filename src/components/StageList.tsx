import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Stage } from '@/api/projects';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CaretRightIcon, CheckIcon } from '@/icons';
import { box, colors, space } from '@/theme';

const few = 4;

// A long list shows only the work going on now, with one stage before it and the next ones, until the person asks for all
export function StageList({ stages, onPress }: { stages: Stage[]; onPress?: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const open = stages.findIndex((one) => one.state === 'now');
  const now = open >= 0 ? open : stages.findIndex((one) => one.state === 'next' || one.state === 'hold');
  const from = Math.min(Math.max(0, (now < 0 ? stages.length : now) - 1), stages.length - few);
  const short = !all && stages.length > few + 2;
  return (
    <View style={[box, { overflow: 'hidden' }]}>
      {(short ? stages.slice(from, from + few) : stages).map(({ id, name, state }, i) => (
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
      {short && (
        <View style={styles.line}>
          <Button title={text.projectPage.allStages(stages.length)} kind="link" onPress={() => setAll(true)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: 10 },
  line: { borderTopWidth: 1, borderColor: colors.line },
  mark: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: colors.green },
  now: { borderWidth: 7, borderColor: colors.primary },
  next: { borderWidth: 2, borderColor: colors.dot },
});
