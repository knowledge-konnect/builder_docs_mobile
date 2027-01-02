import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Work } from '@/api/projects';
import { Press } from '@/components/Press';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { box, colors, space } from '@/theme';

// A project in a list, with its stage and progress
export function WorkCard({ work, note, stage, onPress, children }: PropsWithChildren<{ work: Work; note: string; stage: string; onPress?: () => void }>) {
  const words = (
    <>
      <View>
        <Text size="heading">{work.name}</Text>
        {note !== '' && (
          <Text size="small" color={colors.muted}>
            {note}
          </Text>
        )}
      </View>
      <View style={{ gap: space.s }}>
        <View style={styles.row}>
          <Text size="strong" style={{ flex: 1 }}>
            {stage}
          </Text>
          <Text size="small">{text.percentDone(work.percent)}</Text>
        </View>
        <ProgressBar percent={work.percent} />
      </View>
      {children}
    </>
  );
  // Without onPress it is not a button, so a button inside it works
  if (!onPress) return <View style={styles.card}>{words}</View>;
  return (
    <Press accessibilityRole="button" onPress={onPress} depth={0.985} style={styles.card}>
      {words}
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { ...box, gap: 14, padding: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
});
