import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { me } from '@/api/account';
import { phoneOf } from '@/api/people';
import { reportPath } from '@/api/reports';
import { type Entry, getStatement } from '@/api/statement';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { DayField } from '@/components/DayField';
import { Facts } from '@/components/Facts';
import { Group } from '@/components/Group';
import { List, type Row } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { ListScreen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { openWhatsApp } from '@/contact';
import { today } from '@/dates';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { ArrowDownLeftIcon, InvoiceIcon, WhatsappLogoIcon } from '@/icons';
import { shareFile } from '@/sharePdf';
import { colors, space } from '@/theme';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.statement;
type Period = keyof typeof words.periods;
const periods = (Object.keys(words.periods) as Period[]).map((value) => ({ value, title: words.periods[value] }));
const inMessage = 15; // a longer WhatsApp message is hard to read

// The year of accounts starts on 1 April
const yearStart = () => `${Number(today().slice(5, 7)) >= 4 ? today().slice(0, 4) : Number(today().slice(0, 4)) - 1}-04-01`;
const firstDay = (period: Period) => (period === 'month' ? `${today().slice(0, 7)}-01` : period === 'year' ? yearStart() : '');

// Every invoice and payment of one customer, with what was left after each. person is a contact's id.
export default function StatementPage() {
  const { person } = useLocalSearchParams<{ person: string }>();
  const [period, setPeriod] = useState<Period>('all');
  const [days, setDays] = useState({ from: '', to: '' });
  const wrong = period === 'other' && days.from !== '' && days.to !== '' && days.from > days.to;
  const from = wrong ? '' : period === 'other' ? days.from : firstDay(period);
  const to = wrong || period !== 'other' ? '' : days.to;
  const { data, failed, load, pull } = useLoad(useCallback(() => getStatement(person, from, to), [person, from, to]));
  const sending = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;

  const { customer, summary, entries } = data;
  const left: [string, string] = summary.closingBalance < 0 ? [words.advance, rupees(-summary.closingBalance)] : [words.left, rupees(summary.closingBalance)];
  const share = () => {
    const real = entries.filter((one) => !one.voided);
    const shown = real.slice(-inMessage);
    const lines = shown.map((one) => words.line(dayWithYear(one.date), one.type === 'invoice' ? words.invoice : words.payment, one.reference, rupees(one.debit || one.credit)));
    if (real.length > shown.length) lines.unshift(words.earlier(real.length - shown.length));
    openWhatsApp(words.message(customer.name, lines.join('\n'), left.join(': '), me()?.company ?? ''), phoneOf(customer.mobile));
  };
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={words.title} note={customer.name} />}
      footer={
        entries.length > 0 && (
          <View style={{ gap: space.s }}>
            {sending.problem !== '' && <Text color={colors.red}>{sending.problem}</Text>}
            <Button title={text.report.pdf} busy={sending.busy} onPress={() => sending.run(() => shareFile(reportPath({ id: 'customer', contact: person, from, to }, 'pdf'), `${words.title} ${customer.name}`, 'pdf'), sending.stop, text.report.failed)} />
            <Button title={words.share} kind="whatsapp" icon={WhatsappLogoIcon} onPress={share} />
          </View>
        )
      }
      rows={[...entries].reverse().map(toRow)}
      empty={<Nothing title={words.none} />}
    >
      <Choices options={periods} value={period} onChange={setPeriod} />
      {period === 'other' && (
        <Group>
          <DayField label={words.from} value={days.from} onChange={(value) => setDays({ ...days, from: value })} last={today()} optional />
          <DayField label={words.to} value={days.to} onChange={(value) => setDays({ ...days, to: value })} error={wrong ? words.wrongDays : undefined} optional />
        </Group>
      )}
      <Facts facts={[...(from ? [[words.opening, rupees(summary.openingBalance)] as [string, string]] : []), [words.invoiced, rupees(summary.totalInvoiced)], [words.paid, rupees(summary.totalPayments)], left]} />
      {data.bookings.length > 0 && (
        <Section title={words.flats}>
          <List rows={data.bookings.map((one) => ({ key: one.id, title: text.flats.flat(one.unit ?? ''), note: [one.project, text.booking.states[one.status]].filter(Boolean).join(', '), right: <Text size="strong">{rupees(one.agreementValue)}</Text>, onPress: () => router.push(`/booking/${one.id}`) }))} />
        </Section>
      )}
    </ListScreen>
  );
}

const toRow = ({ type, id, date, reference, debit, credit, balance, voided }: Entry): Row => ({
  key: `${type} ${id}`,
  icon: type === 'invoice' ? InvoiceIcon : ArrowDownLeftIcon,
  tone: type === 'invoice' ? undefined : 'green',
  title: type === 'invoice' ? words.invoice : words.payment,
  note: [reference, dayWithYear(date)].filter(Boolean).join('\n'),
  onPress: () => router.push(type === 'invoice' ? `/invoice/${id}` : `/receipt/${id}`),
  right: (
    <View style={{ alignItems: 'flex-end' }}>
      <Text size="strong" color={voided ? colors.muted : type === 'invoice' ? colors.text : colors.green}>
        {voided ? words.cancelled : rupees(debit || credit)}
      </Text>
      <Text size="small" color={colors.muted}>
        {balance < 0 ? words.balanceAdvance(rupees(-balance)) : words.balance(rupees(balance))}
      </Text>
    </View>
  ),
});
