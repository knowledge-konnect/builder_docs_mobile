import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type DeliveryForm, getOrder, newDeliveryNumber, type Order, saveDelivery } from '@/api/orders';
import { DayField, paidDays } from '@/components/DayField';
import { Field } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { today } from '@/dates';
import { text } from '@/en';
import { box, colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.delivery;
const decimal = (typed: string) => typed.replace(/[^\d.]/g, '');

// Material that came on a purchase order. It starts with all that is still to come.
export default function NewDelivery() {
  const { project, order } = useLocalSearchParams<{ project: string; order: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getOrder(project, order), [project, order]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} />;
  return <Form projectId={project} order={data} />;
}

function Form({ projectId, order }: { projectId: string; order: Order }) {
  const [number] = useState(newDeliveryNumber);
  const [left] = useState(() => new Map(order.items.map((one) => [one.id, Math.max(0, Math.round((one.quantity - one.came) * 10000) / 10000)])));
  const [before] = useState<DeliveryForm>(() => ({ lines: order.items.map((one) => ({ id: one.id, good: String(left.get(one.id)), bad: '' })), date: today(), challan: '', note: '' }));
  const [form, setForm] = useState(before);
  const set = (change: Partial<DeliveryForm>) => setForm({ ...form, ...change });
  const saving = useSave();
  const change = (id: string, next: { good?: string; bad?: string }) => set({ lines: form.lines.map((one) => (one.id === id ? { ...one, ...next } : one)) });
  const tooMany = (one: DeliveryForm['lines'][number]) => Number(one.good) > (left.get(one.id) ?? 0);
  const wrong = form.lines.find(tooMany);
  const nothing = !form.lines.some((one) => Number(one.good) > 0 || Number(one.bad) > 0);
  const save = () =>
    saving.run(
      () => saveDelivery(projectId, order.id, form, number),
      () => {
        showToast(text.saved);
        router.back();
      },
    );
  return (
    <Screen header={<TopBar title={words.title} note={`${order.supplier}, ${order.number}`} />} footer={<SaveFooter saving={saving} title={words.save} missing={nothing ? words.need : wrong && words.tooMany((left.get(wrong.id) ?? 0).toLocaleString('en-IN'))} onPress={save} />}>
      <LeaveGuard when={JSON.stringify(form) !== JSON.stringify(before) && !saving.busy} />
      {order.items.map((item) => {
        const line = form.lines.find((one) => one.id === item.id);
        const rest = (left.get(item.id) ?? 0).toLocaleString('en-IN');
        return (
          line && (
            <View key={item.id} style={styles.item}>
              <View>
                <Text size="strong">{item.name}</Text>
                <Text size="small" color={colors.muted}>
                  {words.left([rest, item.unit].filter(Boolean).join(' '))}
                </Text>
              </View>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Field label={words.good} accessibilityLabel={`${item.name}: ${words.good}`} value={line.good} onChangeText={(good) => change(item.id, { good: decimal(good) })} error={tooMany(line) ? words.tooMany(rest) : undefined} keyboardType="decimal-pad" maxLength={12} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label={words.bad} accessibilityLabel={`${item.name}: ${words.bad}`} value={line.bad} placeholder="0" onChangeText={(bad) => change(item.id, { bad: decimal(bad) })} keyboardType="decimal-pad" maxLength={12} />
                </View>
              </View>
            </View>
          )
        );
      })}
      <Group>
        <DayField label={words.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <Fold title={words.more} shows={[form.challan, form.note].filter(Boolean).join(', ')}>
          <Field label={words.challan} value={form.challan} onChangeText={(challan) => set({ challan })} autoCapitalize="characters" autoCorrect={false} maxLength={100} />
          <Field label={text.note} value={form.note} onChangeText={(note) => set({ note })} multiline maxLength={1000} />
        </Fold>
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { ...box, gap: space.m, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m },
});
