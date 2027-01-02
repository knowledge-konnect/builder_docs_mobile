import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { getReport } from '@/api/reports';
import { Budget } from '@/components/Budget';
import { Loading } from '@/components/Loading';
import { MonthBars } from '@/components/MonthBars';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees, wholeRupees } from '@/format';
import { box, colors, space } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.reports;

export default function Reports() {
  const { data, failed, load, pull } = useLoad(getReport, 'reports');
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} look="cards" />;
  return (
    <Screen pull={pull} header={<TopBar title={words.title} />}>
      <View style={styles.tiles}>
        <Tile title={words.received} amount={data.received} href="/history?show=in" />
        <Tile title={words.spent} amount={data.spent} href="/history?show=out" />
        <Tile title={text.home.collect} amount={data.toCollect} href="/money?show=collect" />
        <Tile title={text.home.pay} amount={data.toPay} href="/money?show=pay" />
      </View>
      <Section title={words.months}>
        <MonthBars months={data.months} />
      </Section>
      <Section title={text.projects.title}>
        {data.projects.length === 0 && <Nothing title={text.work.none} />}
        <View style={{ gap: space.m }}>
          {data.projects.map(({ id, name, received, spent, toCollect, budget }) => (
            <Pressable key={id} accessibilityRole="button" onPress={() => router.push(`/project/${id}`)} style={({ pressed }) => [styles.project, pressed && { backgroundColor: colors.soft }]}>
              <Text size="strong">{name}</Text>
              {received || spent || toCollect ? (
                <>
                  <Line name={words.received} amount={received} />
                  <Line name={words.spent} amount={spent} />
                  <Line name={text.home.collect} amount={toCollect} />
                  {received !== spent && (
                    <View style={styles.result}>
                      <Line name={received < spent ? words.short : words.over} amount={Math.abs(received - spent)} color={received < spent ? colors.red : colors.green} />
                    </View>
                  )}
                  {!!budget && (
                    <View style={styles.result}>
                      <Budget budget={budget} spent={spent} />
                    </View>
                  )}
                </>
              ) : (
                <Text color={colors.muted}>{words.nothing}</Text>
              )}
            </Pressable>
          ))}
        </View>
      </Section>
      <Text size="small" color={colors.muted}>
        {words.note}
      </Text>
    </Screen>
  );
}

function Tile({ title, amount, href }: { title: string; amount: number; href: Href }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.navigate(href)} style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.soft }]}>
      <Text size="small" color={colors.muted}>
        {title}
      </Text>
      <Text size="amount" numberOfLines={1} adjustsFontSizeToFit>
        {wholeRupees(amount)}
      </Text>
    </Pressable>
  );
}

function Line({ name, amount, color }: { name: string; amount: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.m }}>
      <Text color={colors.muted} style={{ flex: 1 }}>
        {name}
      </Text>
      <Text size="strong" color={color}>
        {rupees(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  tile: { ...box, flexGrow: 1, flexBasis: '45%', gap: 2, padding: 16 },
  project: { ...box, gap: space.xs, padding: 16 },
  result: { marginTop: space.xs, paddingTop: space.s, borderTopWidth: 1, borderColor: colors.line },
});
