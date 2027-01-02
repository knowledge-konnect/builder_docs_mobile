import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { getOrders } from '@/api/orders';
import { Button } from '@/components/Button';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { orderTones, Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees, shortDay } from '@/format';
import { PlusIcon } from '@/icons';
import { useLoad } from '@/useLoad';

const words = text.orders;

// The purchase orders of one project
export default function Orders() {
  const { project, name } = useLocalSearchParams<{ project: string; name?: string }>();
  const { data: orders, failed, load, pull } = useLoad(useCallback(() => getOrders(project), [project]));
  if (!orders || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={words.title} note={name} />}
      footer={<Button title={words.add} icon={PlusIcon} onPress={() => router.push(`/new-order?project=${project}`)} />}
      empty={<Nothing picture title={words.none} />}
      rows={orders.map((one) => ({ key: one.id, title: one.supplier, note: [one.items.map((item) => item.name).join(', '), rupees(one.total), shortDay(one.date)].join(', '), right: <View><Pill title={words.states[one.state]} tone={orderTones[one.state]} /></View>, onPress: () => router.push(`/order/${one.id}?project=${project}`) }))}
    />
  );
}
