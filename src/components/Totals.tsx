import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { rupees } from '@/format';
import { box, colors, space } from '@/theme';

type Line = { name: string; amount: number; color?: string };

// What a form adds up to. The last line is the largest.
export function Totals({ lines }: { lines: Line[] }) {
  return (
    <View style={styles.box}>
      {lines.map(({ name, amount, color }, i) => {
        const last = i === lines.length - 1;
        return (
          <View key={name} style={styles.line}>
            <Text size={last ? 'strong' : undefined} color={last ? colors.text : colors.muted} style={{ flex: 1 }}>
              {name}
            </Text>
            <Text size={last ? 'heading' : undefined} color={color}>
              {amount < 0 ? `-${rupees(-amount)}` : rupees(amount)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...box, gap: space.xs, padding: 16, backgroundColor: colors.card },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.m },
});
