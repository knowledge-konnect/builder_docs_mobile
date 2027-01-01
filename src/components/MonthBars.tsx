import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Month } from '@/api/reports';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { monthYear, rupees, shortRupees } from '@/format';
import { box, colors, radius, space } from '@/theme';

const words = text.reports;
const tall = 140;

// Money received and spent in each month. A tap on a month shows its amounts.
export function MonthBars({ months }: { months: Month[] }) {
  const [chosen, setChosen] = useState(months.length - 1);
  const most = Math.max(...months.flatMap((one) => [one.received, one.spent]));
  const top = roundUp(most);
  const now = months[chosen];
  const height = (amount: number) => (top ? Math.max(amount > 0 ? 3 : 0, (amount / top) * tall) : 0);
  return (
    <View style={[box, { gap: space.l, padding: 16 }]}>
      <View style={{ gap: space.s }}>
        <Text size="strong">{monthYear(now.month)}</Text>
        <View style={{ flexDirection: 'row', gap: space.l }}>
          <Key color={colors.chartIn} title={words.received} amount={now.received} />
          <Key color={colors.chartOut} title={words.spent} amount={now.spent} />
        </View>
      </View>
      {most > 0 && (
        <View>
          <View style={[styles.line, { top: 20 }]} />
          <View style={[styles.line, { top: 20 + tall / 2 }]} />
          <Text size="small" color={colors.muted} style={{ height: 20 }}>
            {shortRupees(top)}
          </Text>
          <View style={{ flexDirection: 'row' }}>
            {months.map((one, i) => (
              <Pressable key={one.month} accessibilityRole="button" accessibilityState={{ selected: i === chosen }} accessibilityLabel={`${monthYear(one.month)}: ${words.received} ${rupees(one.received)}, ${words.spent} ${rupees(one.spent)}`} onPress={() => setChosen(i)} style={{ flex: 1 }}>
                <View style={styles.bars}>
                  <View style={[styles.bar, { height: height(one.received), backgroundColor: colors.chartIn }]} />
                  <View style={[styles.bar, { height: height(one.spent), backgroundColor: colors.chartOut }]} />
                </View>
                <View style={[styles.month, i === chosen && { backgroundColor: colors.soft }]}>
                  <Text size="small" color={i === chosen ? colors.text : colors.muted} maxFontSizeMultiplier={1.1}>
                    {monthYear(one.month).slice(0, 3)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// The next round amount: 1, 2 or 5 with zeros
function roundUp(amount: number) {
  if (amount <= 0) return 0;
  const zeros = 10 ** Math.floor(Math.log10(amount));
  return ([1, 2, 5, 10].find((one) => one * zeros >= amount) ?? 10) * zeros;
}

function Key({ color, title, amount }: { color: string; title: string; amount: number }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
        <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
        <Text size="small" color={colors.muted}>
          {title}
        </Text>
      </View>
      <Text size="heading">{rupees(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.line },
  bars: { height: tall, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, borderBottomWidth: 1, borderColor: colors.border },
  bar: { width: 14, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  month: { minHeight: 32, marginTop: space.xs, marginHorizontal: 2, alignItems: 'center', justifyContent: 'center', borderRadius: radius.s },
});
