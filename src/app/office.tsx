import { router } from 'expo-router';
import { View } from 'react-native';
import { getOffice } from '@/api/office';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { useLoad } from '@/useLoad';

const words = text.office;

export default function Office() {
  const { data, failed, load, pull } = useLoad(getOffice, 'office expenses');
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={words.title} />}
      footer={<Button title={words.add} icon={PlusIcon} onPress={() => router.push('/new-office')} />}
      empty={<Nothing picture title={words.none} />}
      rows={data.list.map(({ id, form }) => ({
        key: id,
        title: form.note || form.type,
        note: [form.note && form.type, form.paidTo, dayWithYear(form.date), form.paid && text.paidBy[form.paidBy]].filter(Boolean).join(', '),
        onPress: () => router.push(`/office-expense/${id}`),
        right: (
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text size="strong">{rupees(form.amount ?? 0)}</Text>
            {!form.paid && <Pill title={words.unpaid} tone="soon" />}
          </View>
        ),
      }))}
    >
      {data.list.length > 0 && <Facts facts={[[words.paid, rupees(data.paid)], [words.unpaid, rupees(data.unpaid)]]} />}
    </ListScreen>
  );
}
