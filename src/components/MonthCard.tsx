import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Month } from '@/api/reports';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { monthYear, rupees, shortRupees, wholeRupees } from '@/format';
import { isStill } from '@/motion';
import { box, colors, fonts, lift, space } from '@/theme';

const words = text.home;

// Money received and spent this month, with the five months before it. A tap on a month shows its amounts.
export function MonthCard({ months }: { months: Month[] }) {
  const tall = useWindowDimensions().height < 720 ? 36 : 76;
  const [chosen, setChosen] = useState(months.length - 1);
  const [shown] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (isStill()) return;
    shown.setValue(0.2);
    Animated.timing(shown, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [shown, chosen]);
  const most = Math.max(...months.flatMap((one) => [one.received, one.spent]));
  const { month, received, spent } = months[chosen];
  const height = (amount: number) => (most ? Math.max(amount > 0 ? 3 : 0, (amount / most) * tall) : 0);
  const left = received - spent;
  return (
    <View style={{ gap: space.l }}>
      <View style={styles.top}>
        <Animated.View style={{ flex: 1, opacity: shown }}>
          <Text size="small" color={colors.onNavy}>
            {words.receivedIn(monthYear(month).split(' ')[0])}
          </Text>
          <Text size="hero" color={colors.white} numberOfLines={1} adjustsFontSizeToFit>
            {wholeRupees(received)}
          </Text>
        </Animated.View>
        {left !== 0 && (
          <View style={styles.pill}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: left > 0 ? '#EAF4EE' : colors.nameGold }} />
            <Text size="small" color={colors.white} style={{ fontFamily: fonts.semibold }}>
              {left > 0 ? words.monthLeft(shortRupees(left)) : words.monthShort(shortRupees(-left))}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.card}>
      {most > 0 && (
        <View style={{ flexDirection: 'row' }}>
          {months.map((one, i) => {
            const on = i === chosen;
            return (
              <Pressable key={one.month} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${monthYear(one.month)}: ${words.received} ${rupees(one.received)}, ${words.spent} ${rupees(one.spent)}`} onPress={() => setChosen(i)} style={{ flex: 1 }}>
                <View style={[styles.bars, { height: tall }, !on && { opacity: 0.5 }]}>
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
      <View style={styles.sums}>
        <Key color={colors.chartIn} name={words.received} value={shortRupees(received)} />
        <View style={{ width: 1, backgroundColor: colors.line }} />
        <Key color={colors.chartOut} name={words.spent} value={shortRupees(spent)} />
      </View>
    </View>
    </View>
  );
}

const Key = ({ color, name, value }: { color: string; name: string; value: string }) => (
  <View style={{ flex: 1, gap: 2 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text size="small" color={colors.muted}>
        {name}
      </Text>
    </View>
    <Text size="heading">{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: { ...box, gap: space.m, padding: 16, boxShadow: lift.high },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, backgroundColor: colors.navySoft, marginTop: 4 },
  sums: { flexDirection: 'row', gap: space.l, paddingTop: 14, borderTopWidth: 1, borderColor: colors.line },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 },
  bar: { width: 12, borderRadius: 6 },
  line: { height: 1, backgroundColor: 'transparent' },
  month: { paddingVertical: space.xs, textAlign: 'center' },
});
