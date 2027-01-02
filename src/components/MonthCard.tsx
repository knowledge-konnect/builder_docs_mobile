import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Month } from '@/api/reports';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { monthYear, rupees, shortRupees, wholeRupees } from '@/format';
import { box, colors, fonts, space, status } from '@/theme';

const words = text.home;
const tall = 76;

// Money received and spent this month, with the five months before it. A tap on a month shows its amounts.
export function MonthCard({ months }: { months: Month[] }) {
  const [chosen, setChosen] = useState(months.length - 1);
  const most = Math.max(...months.flatMap((one) => [one.received, one.spent]));
  const { month, received, spent } = months[chosen];
  const height = (amount: number) => (most ? Math.max(amount > 0 ? 3 : 0, (amount / most) * tall) : 0);
  const left = received - spent;
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text size="small" color={colors.muted}>
            {words.receivedIn(monthYear(month).split(' ')[0])}
          </Text>
          <Text size="hero" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 26, lineHeight: 34 }}>
            {wholeRupees(received)}
          </Text>
        </View>
        {left !== 0 && (
          <View style={[styles.pill, { backgroundColor: left > 0 ? status.good.back : status.late.back }]}>
            <Text size="small" color={left > 0 ? colors.green : colors.red} style={{ fontFamily: fonts.semibold }}>
              {left > 0 ? words.monthLeft(shortRupees(left)) : words.monthShort(shortRupees(-left))}
            </Text>
          </View>
        )}
      </View>
      {most > 0 && (
        <View style={{ flexDirection: 'row' }}>
          {months.map((one, i) => {
            const on = i === chosen;
            return (
              <Pressable key={one.month} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${monthYear(one.month)}: ${words.received} ${rupees(one.received)}, ${words.spent} ${rupees(one.spent)}`} onPress={() => setChosen(i)} style={{ flex: 1 }}>
                <View style={[styles.bars, !on && { opacity: 0.5 }]}>
                  <View style={[styles.bar, { height: height(one.received), backgroundColor: colors.chartIn }]} />
                  <View style={[styles.bar, { height: height(one.spent), backgroundColor: colors.chartOut }]} />
                </View>
                <View style={styles.line} />
                <Text size="small" color={on ? colors.text : colors.muted} maxFontSizeMultiplier={1.1} style={[styles.month, on && { fontFamily: fonts.semibold }]}>
                  {monthYear(one.month).slice(0, 3)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l }}>
        <Key color={colors.chartIn} words={`${words.received} ${shortRupees(received)}`} />
        <Key color={colors.chartOut} words={`${words.spent} ${shortRupees(spent)}`} />
      </View>
    </View>
  );
}

const Key = ({ color, words: name }: { color: string; words: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
    <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
    <Text size="small" color={colors.muted}>
      {name}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  card: { ...box, gap: space.m, padding: 16, boxShadow: '0 8px 24px rgba(30, 42, 50, 0.10)' },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 14 },
  bars: { height: tall, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  bar: { width: 14, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  line: { height: 1, backgroundColor: colors.border },
  month: { paddingVertical: space.xs, textAlign: 'center' },
});
