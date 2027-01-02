import { router } from 'expo-router';
import { getMonths } from '@/api/reports';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { MonthBars } from '@/components/MonthBars';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { reports } from '@/reportList';
import { colors } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.reports;

export default function Reports() {
  const { data: months, failed, load, pull } = useLoad(getMonths, 'reports-2');
  if (!months || failed) return <Loading failed={failed} retry={load} title={words.title} look="cards" />;
  return (
    <Screen pull={pull} header={<TopBar title={words.title} />}>
      <List rows={reports.map(({ id, title, note, icon, tone }) => ({ key: id, title, note, icon, tone, onPress: () => router.push(`/report?id=${id}`) }))} />
      <Section title={words.months}>
        <MonthBars months={months} />
      </Section>
      <Text size="small" color={colors.muted}>
        {words.note}
      </Text>
    </Screen>
  );
}
