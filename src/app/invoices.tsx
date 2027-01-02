import { router } from 'expo-router';
import { View } from 'react-native';
import { getInvoices, type Invoice } from '@/api/invoices';
import { Button } from '@/components/Button';
import { InvoicePill } from '@/components/InvoicePill';
import { useFind } from '@/components/Find';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { ListScreen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { useLoad } from '@/useLoad';

const title = text.more.invoices.title;

const filters = [
  { title: text.invoice.toCollect, is: (one: Invoice) => one.state === 'unpaid' || one.state === 'part_paid' || one.state === 'late' },
  { title: text.invoice.state.late, is: (one: Invoice) => one.state === 'late' },
  { title: text.invoice.state.paid, is: (one: Invoice) => one.state === 'paid' },
  { title: text.invoice.state.draft, is: (one: Invoice) => one.state === 'draft' },
  { title: text.invoice.state.cancelled, is: (one: Invoice) => one.state === 'cancelled' },
];

export default function Invoices() {
  const { data: invoices, failed, load, pull } = useLoad(getInvoices, 'invoices');
  const find = useFind(invoices ?? [], { words: (one) => `${one.customer} ${one.number} ${one.project}`, hint: text.invoice.find, filters });
  if (!invoices || failed) return <Loading failed={failed} retry={load} title={title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={title} />}
      footer={<Button title={text.invoice.add} icon={PlusIcon} onPress={() => router.push('/new-invoice')} />}
      empty={find.on ? find.empty : <Nothing picture title={text.invoice.none} />}
      rows={find.found.map(({ id, number, customer, project, projectId, amount, state }) => ({
        key: id,
        title: customer,
        note: [number, projectId && project].filter(Boolean).join(', '),
        onPress: () => router.push(`/invoice/${id}`),
        right: (
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text size="strong">{rupees(amount)}</Text>
            <View>
              <InvoicePill state={state} />
            </View>
          </View>
        ),
      }))}
    >
      {find.bar}
    </ListScreen>
  );
}
