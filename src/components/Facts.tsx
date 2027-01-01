import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { box, colors, space } from '@/theme';

// Name on the left, value on the right
export function Facts({ facts }: { facts: [name: string, value: string][] }) {
  return (
    <View style={styles.box}>
      {facts.map(([name, value], i) => (
        <View key={name} style={[styles.row, i > 0 && styles.line]}>
          <Text color={colors.muted}>{name}</Text>
          <Text size="strong" style={{ flex: 1, textAlign: 'right' }}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...box, alignSelf: 'stretch', paddingHorizontal: 16 },
  row: { flexDirection: 'row', gap: space.m, paddingVertical: space.m },
  line: { borderTopWidth: 1, borderColor: colors.line },
});
