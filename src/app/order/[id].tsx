import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { cancelOrder, type Delivery, getOrder, removeDelivery, setOrderState } from '@/api/orders';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu, type MenuItem } from '@/components/Menu';
import { Nothing } from '@/components/Nothing';
import { orderTones, Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { CheckCircleIcon, ProhibitIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.orders;
const amountOf = (quantity: number, unit: string) => [quantity.toLocaleString('en-IN'), unit].filter(Boolean).join(' ');

// One purchase order: what was ordered, what came, and the supplier's bill
export default function OrderPage() {
  const { id, project } = useLocalSearchParams<{ id: string; project: string }>();
  const { data: one, failed, load, pull } = useLoad(useCallback(() => getOrder(project, id), [project, id]));
  const [chosen, setChosen] = useState<Delivery>();
  const placing = useSave();
  if (!one || failed) return <Loading failed={failed} retry={load} title={words.one} />;
  const changed = (toast: string) => {
    placing.stop();
    showToast(toast);
    load();
  };
  const came = one.deliveries.length > 0;
  const toBill = Math.max(0, Math.round((one.total - one.billed) * 100) / 100);
  const items: MenuItem[] = [
    ...(one.state === 'approved' ? [{ title: words.close, icon: CheckCircleIcon, ask: { title: words.close, note: words.closeNote, button: words.close, safe: true, run: () => setOrderState(id, 'closed'), done: () => changed(text.saved) } }] : []),
    ...(!came && (one.state === 'approved' || one.state === 'draft') ? [{ title: words.cancel, icon: ProhibitIcon, ask: { title: words.cancelTitle(one.number), note: words.cancelNote, button: words.cancel, run: () => cancelOrder(id), done: () => changed(words.cancelled) } }] : []),
  ];
  const bill = () => router.push(`/add-expense?project=${project}&order=${id}&supplier=${one.supplierId}&amount=${toBill}&note=${encodeURIComponent(`${one.number}: ${one.items.map((item) => item.name).join(', ')}`.slice(0, 200))}`);
  return (
    <Screen
      pull={pull}
      header={<TopBar title={one.supplier} note={one.number} right={items.length > 0 && <Menu items={items} />} />}
      footer={
        <View style={{ gap: space.s }}>
          {placing.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
              {placing.problem}
            </Text>
          )}
          {one.state === 'draft' && <Button title={words.approve} busy={placing.busy} onPress={() => placing.run(() => setOrderState(id, 'approved'), () => changed(text.saved))} />}
          {one.state === 'approved' && <Button title={words.receive} onPress={() => router.push(`/new-delivery?project=${project}&order=${id}`)} />}
          {came && toBill > 0 && one.state !== 'cancelled' && <Button title={words.bill} kind={one.state === 'approved' ? 'outline' : 'main'} onPress={bill} />}
        </View>
      }
    >
      <View style={styles.top}>
        <Text size="hero">{rupees(one.total)}</Text>
        <View>
          <Pill title={words.states[one.state]} tone={orderTones[one.state]} />
        </View>
      </View>
      <Section title={words.items}>
        <List rows={one.items.map((item) => ({ key: item.id, title: item.name, note: `${words.came(item.came.toLocaleString('en-IN'), amountOf(item.quantity, item.unit))}, ${rupees(item.rate)}`, noteColor: item.came >= item.quantity ? colors.green : undefined, right: <Text size="strong">{rupees(item.amount)}</Text> }))} />
      </Section>
      <Facts
        facts={(
          [
            [words.date, dayWithYear(one.date)],
            [words.expected, one.expected && dayWithYear(one.expected)],
            [words.tax, one.tax ? rupees(one.tax) : ''],
            [words.billed, one.billed ? rupees(one.billed) : ''],
            [text.note, one.note],
          ] as [string, string][]
        ).filter(([, value]) => value)}
      />
      <Section title={words.deliveries}>
        {came ? <List rows={one.deliveries.map((row) => ({ key: row.id, title: dayWithYear(row.date), note: row.lines.map((line) => `${line.name}: ${text.delivery.line(line.good.toLocaleString('en-IN'), String(line.bad))}`).join(', '), onPress: () => setChosen(row) }))} /> : <Nothing title={words.noDeliveries} />}
      </Section>
      <Sheet title={chosen ? dayWithYear(chosen.date) : ''} open={!!chosen} close={() => setChosen(undefined)}>
        {chosen && (
          <DeliveryDetails
            one={chosen}
            removed={() => {
              setChosen(undefined);
              changed(text.delivery.removed);
            }}
          />
        )}
      </Sheet>
    </Screen>
  );
}

function DeliveryDetails({ one, removed }: { one: Delivery; removed: () => void }) {
  const removing = useSave();
  const facts = [...one.lines.map((line): [string, string] => [line.name, [text.delivery.line(line.good.toLocaleString('en-IN'), String(line.bad)), line.note].filter(Boolean).join(', ')]), [text.delivery.challan, one.challan], [text.note, one.note], [text.delivery.number, one.number]] as [string, string][];
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Facts facts={facts.filter(([, value]) => value)} />
      {removing.problem !== '' && <Text color={colors.red}>{removing.problem}</Text>}
      <View style={{ gap: space.s }}>
        <Button title={text.delivery.remove} kind="danger" busy={removing.busy} onPress={() => removing.run(() => removeDelivery(one.id), removed)} />
        <Text size="small" color={colors.muted}>
          {text.delivery.removeNote}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', gap: space.s, paddingVertical: space.s } });
