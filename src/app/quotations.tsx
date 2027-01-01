import { View } from 'react-native';
import { getQuotations } from '@/api/quotations';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { useLoad } from '@/useLoad';

const tones = { Draft: 'plain', Generated: 'soon', Sent: 'soon', Accepted: 'good', Rejected: 'late', Expired: 'late', Completed: 'good', Cancelled: 'plain' } as const;

export default function Quotations() {
  const { data: quotations, failed, load, pull } = useLoad(getQuotations);
  if (!quotations || failed) return <Loading failed={failed} retry={load} />;
  return (
    <Screen pull={pull} header={<TopBar title={text.more.quotations.title} />}>
      {quotations.length === 0 && <Nothing picture title={text.quotations.none} />}
      <List
        rows={quotations.map(({ id, number, customer, amount, status }) => ({
          key: id,
          title: customer,
          note: number,
          right: (
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text size="strong">{rupees(amount)}</Text>
              <View>
                <Pill title={text.quotationStatus[status]} tone={tones[status]} />
              </View>
            </View>
          ),
        }))}
      />
    </Screen>
  );
}
