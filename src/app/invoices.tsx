import { router } from 'expo-router';
import { View } from 'react-native';
import { getInvoices } from '@/api/invoices';
import { Button } from '@/components/Button';
import { InvoicePill } from '@/components/InvoicePill';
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

export default function Invoices() {
  const { data: invoices, failed, load, pull } = useLoad(getInvoices, 'invoices');
  if (!invoices || failed) return <Loading failed={failed} retry={load} title={title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={title} />}
      footer={<Button title={text.invoice.add} icon={PlusIcon} onPress={() => router.push('/new-invoice')} />}
      empty={<Nothing picture title={text.invoice.none} />}
      rows={invoices.map(({ id, number, customer, project, projectId, amount, state }) => ({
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
    />
  );
}
