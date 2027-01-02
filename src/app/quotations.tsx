import { router } from 'expo-router';
import { View } from 'react-native';
import { getQuotations, type Quotation } from '@/api/quotations';
import { Button } from '@/components/Button';
import { useFind } from '@/components/Find';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { useLoad } from '@/useLoad';

const tones = { Draft: 'plain', Generated: 'soon', Sent: 'soon', Accepted: 'good', Rejected: 'late', Expired: 'late', Completed: 'good', Cancelled: 'plain' } as const;

const filters = [
  { title: text.quotationStatus.Draft, is: (one: Quotation) => one.status === 'Draft' },
  { title: text.quotations.waiting, is: (one: Quotation) => one.status === 'Generated' || one.status === 'Sent' },
  { title: text.quotationStatus.Accepted, is: (one: Quotation) => one.status === 'Accepted' || one.status === 'Completed' },
  { title: text.quotationStatus.Rejected, is: (one: Quotation) => one.status === 'Rejected' || one.status === 'Expired' || one.status === 'Cancelled' },
];

export default function Quotations() {
  const { data: quotations, failed, load, pull } = useLoad(getQuotations, 'quotations');
  const find = useFind(quotations ?? [], { words: (one) => `${one.customer} ${one.number}`, hint: text.quotations.find, filters });
  if (!quotations || failed) return <Loading failed={failed} retry={load} title={text.more.quotations.title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={text.more.quotations.title} />}
      footer={<Button title={text.quotations.add} icon={PlusIcon} onPress={() => router.push('/new-quotation')} />}
      empty={find.on ? find.empty : <Nothing picture title={text.quotations.none} />}
      rows={find.found.map(({ id, number, customer, amount, status }) => ({
          key: id,
          title: customer,
          note: number,
          onPress: () => router.push(`/quotation/${id}`),
          right: (
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text size="strong">{rupees(amount)}</Text>
              <View>
                <Pill title={text.quotationStatus[status]} tone={tones[status]} />
              </View>
            </View>
          ),
        }))}
    >
      {find.bar}
    </ListScreen>
  );
}
