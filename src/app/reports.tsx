import { router } from 'expo-router';
import { getCompany } from '@/api/company';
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
const getAll = async () => {
  const [months, company] = await Promise.all([getMonths(), getCompany()]);
  return { months, sells: !!company.enabled_business_models?.includes('property_development') };
};

export default function Reports() {
  const { data, failed, load, pull } = useLoad(getAll, 'reports-3');
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} look="cards" />;
  return (
    <Screen pull={pull} header={<TopBar title={words.title} />}>
      <List rows={reports.filter((one) => !one.flats || data.sells).map(({ id, title, note, icon, tone }) => ({ key: id, title, note, icon, tone, onPress: () => router.push(`/report?id=${id}`) }))} />
      <Section title={words.months}>
        <MonthBars months={data.months} />
      </Section>
      <Text size="small" color={colors.muted}>
        {words.note}
      </Text>
    </Screen>
  );
}
