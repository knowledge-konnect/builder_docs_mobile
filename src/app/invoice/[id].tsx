import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { getCompany } from '@/api/company';
import { getInvoice } from '@/api/invoices';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { InvoicePill } from '@/components/InvoicePill';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { invoicePage } from '@/invoicePdf';
import { sharePdf } from '@/sharePdf';
import { colors, space } from '@/theme';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.invoice;

export default function InvoicePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => Promise.all([getInvoice(id), getCompany()]), [id]));
  const sharing = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} />;
  const [one, company] = data;
  const real = one.state !== 'draft' && one.state !== 'cancelled';
  return (
    <Screen
      pull={pull}
      header={<TopBar title={one.number || words.title} note={[one.customer, one.projectId && one.project].filter(Boolean).join(', ')} />}
      footer={
        real && (
          <View style={{ gap: space.s }}>
            {sharing.problem !== '' && (
              <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
                {sharing.problem}
              </Text>
            )}
            <Button title={text.quotation.share} busy={sharing.busy} onPress={() => sharing.run(() => sharePdf(invoicePage(one, company), `${words.title} ${one.number}`), sharing.stop, text.quotation.shareFailed)} />
            {one.left > 0 && <Button title={text.projectPage.addPayment} kind="outline" onPress={() => router.push(`/payment?from=${one.projectId || one.customerId}`)} />}
          </View>
        )
      }
    >
      <View style={{ alignItems: 'center', gap: space.s }}>
        <Text size="hero">{rupees(one.amount)}</Text>
        <View>
          <InvoicePill state={one.state} />
        </View>
        {one.state === 'draft' && <Text color={colors.muted}>{text.quotation.website}</Text>}
      </View>
      <Facts
        facts={[
          [text.date, fullDay(one.date)],
          ...(one.dueOn ? [[words.due, fullDay(one.dueOn)] as [string, string]] : []),
          ...(one.taxes.length ? [[words.before, rupees(one.before)] as [string, string]] : []),
          ...one.taxes.map(([name, amount]): [string, string] => [name, rupees(amount)]),
          [text.newQuotation.total, rupees(one.amount)],
          ...(real ? ([[words.paid, rupees(one.paid)], [words.left, rupees(one.left)]] as [string, string][]) : []),
        ]}
      />
      <Section title={text.newQuotation.work}>
        <List rows={one.items.map((item, i) => ({ key: String(i), title: item.name, note: [item.quantity, item.unit, '×', rupees(item.rate)].filter(Boolean).join(' '), right: <Text size="strong">{rupees(item.amount)}</Text> }))} />
      </Section>
    </Screen>
  );
}
