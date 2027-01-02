import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { costOf, emptyOrder, type NewItem, type OrderForm, saveOrder } from '@/api/orders';
import { getSuppliers, type Person } from '@/api/people';
import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { DayField, paidDays } from '@/components/DayField';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { Totals } from '@/components/Totals';
import { TopBar } from '@/components/TopBar';
import { UsualItems } from '@/components/UsualItems';
import { addDays, today } from '@/dates';
import { type Draft, useKeepDraft, WithDraft } from '@/drafts';
import { text } from '@/en';
import { rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { keepItem } from '@/recent';
import { space } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.orders;
const toNumber = (typed: string) => Number(typed.replace(/[^\d.]/g, '')) || 0;

// Material ordered from a supplier for a project
export default function NewOrder() {
  const { project } = useLocalSearchParams<{ project: string }>();
  const { data: suppliers, failed, load } = useLoad(getSuppliers);
  if (!suppliers || failed) return <Loading failed={failed} retry={load} title={words.add} />;
  return (
    <WithDraft<OrderForm> name={`order ${project}`} about={({ items }) => items.map((one) => one.name).join(', ')}>
      {(draft) => <Form projectId={project} suppliers={suppliers} draft={draft} />}
    </WithDraft>
  );
}

function Form({ projectId, suppliers, draft }: { draft: Draft<OrderForm>; projectId: string; suppliers: Person[] }) {
  const [before] = useState(emptyOrder);
  const [typed, setForm] = useState(draft.start ?? before);
  const [open, setOpen] = useState<number>(); // the material that is open. items.length is a new one.
  const added = useAdded(suppliers.map((one) => one.id));
  const saving = useSave();
  const form: OrderForm = { ...typed, supplierId: added.added ?? typed.supplierId };
  const set = (change: Partial<OrderForm>) => setForm({ ...form, ...change });
  const changed = JSON.stringify(form) !== JSON.stringify(before);
  const clearDraft = useKeepDraft(draft, form, changed);
  const work = form.items.reduce((sum, one) => sum + costOf(one), 0);
  const wrongExpected = form.expected !== '' && form.expected < form.date;
  const close = (items: NewItem[]) => {
    set({ items });
    setOpen(undefined);
  };
  const save = () =>
    saving.run(
      () => saveOrder(projectId, form),
      (id) => {
        clearDraft();
        showToast(text.saved);
        router.replace(`/order/${id}?project=${projectId}`);
      },
    );
  return (
    <Screen header={<TopBar title={words.add} />} footer={<SaveFooter saving={saving} title={words.save} missing={!form.supplierId ? words.chooseSupplier : !form.items.length ? words.needItem : wrongExpected && words.wrongExpected} onPress={save} />}>
      <LeaveGuard when={changed && !saving.busy} left={clearDraft} />
      <Group>
        <Select
          label={words.supplier}
          recent="supplier"
          placeholder={words.chooseSupplier}
          options={suppliers.map((one) => ({ value: one.id, title: one.name, note: one.place }))}
          value={form.supplierId}
          onChange={(supplierId) => {
            added.stop();
            setForm({ ...form, supplierId });
          }}
          add={{
            title: words.addSupplier,
            onPress: (name) => {
              setForm(form);
              added.watch();
              router.push(`/new-person?type=supplier&name=${encodeURIComponent(name)}`);
            },
          }}
        />
      </Group>
      <Section title={words.items}>
        {form.items.length > 0 && <List rows={form.items.map((one, i) => ({ key: String(i), title: one.name, note: [one.quantity, one.unit, '×', rupees(one.rate)].filter(Boolean).join(' '), right: <Text size="strong">{rupees(costOf(one))}</Text>, onPress: () => setOpen(i) }))} />}
        <Button title={words.addItem} kind="outline" icon={PlusIcon} onPress={() => setOpen(form.items.length)} />
      </Section>
      {work > 0 && <Totals lines={[...(form.tax ? [{ name: words.items, amount: work }, { name: words.tax, amount: form.tax }] : []), { name: text.newQuotation.total, amount: work + (form.tax ?? 0) }]} />}
      <Section title={text.moreDetails}>
        <Group>
          <DayField label={words.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
          <DayField label={words.expected} value={form.expected} onChange={(expected) => set({ expected })} quick={[3, 7, 15].map((days) => ({ title: text.expense.days(days), day: addDays(today(), days) }))} error={wrongExpected ? words.wrongExpected : undefined} optional />
          <Fold title={words.more} shows={[form.tax ? rupees(form.tax) : '', form.number, form.note].filter(Boolean).join(', ')}>
            <AmountInput label={words.tax} value={form.tax} onChange={(tax) => set({ tax })} />
            <Field label={words.number} placeholder={words.numberNote} value={form.number} onChangeText={(number) => set({ number })} autoCapitalize="characters" autoCorrect={false} maxLength={50} />
            <Field label={text.note} value={form.note} onChangeText={(note) => set({ note })} multiline maxLength={1000} />
          </Fold>
        </Group>
      </Section>
      <Sheet title={open === form.items.length ? words.addItem : words.changeItem} open={open !== undefined} close={() => setOpen(undefined)}>
        {open !== undefined && <ItemForm key={open} item={form.items[open]} save={(item) => close([...form.items.slice(0, open), item, ...form.items.slice(open + 1)])} another={(item) => { set({ items: [...form.items, item] }); setOpen(open + 1); }} remove={() => close(form.items.filter((_, i) => i !== open))} />}
      </Sheet>
    </Screen>
  );
}

function ItemForm({ item, save, another, remove }: { item?: NewItem; another: (item: NewItem) => void; save: (item: NewItem) => void; remove: () => void }) {
  const [name, setName] = useState(item?.name ?? '');
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : '');
  const [unit, setUnit] = useState(item?.unit ?? '');
  const [rate, setRate] = useState(item ? String(item.rate) : '');
  const quantityField = useRef<FieldRef>(null);
  const unitField = useRef<FieldRef>(null);
  const rateField = useRef<FieldRef>(null);
  const now: NewItem = { name: name.trim(), quantity: toNumber(quantity), unit: unit.trim(), rate: toNumber(rate) };
  const ready = !!now.name && !!now.quantity && !!now.rate;
  const keep = (then: (item: NewItem) => void) => () => {
    keepItem('bought', now);
    then(now);
  };
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Group>
        <Field next={quantityField} label={words.items} placeholder={words.itemExample} value={name} onChangeText={setName} autoCapitalize="sentences" maxLength={200} />
      </Group>
      {!item && <UsualItems list="bought" typed={name} onPress={(one) => { setName(one.name); setUnit(one.unit); setRate(String(one.rate)); quantityField.current?.focus(); }} />}
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field ref={quantityField} next={unitField} label={words.quantity} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field ref={unitField} next={rateField} label={words.unit} placeholder={words.unitExample} value={unit} onChangeText={setUnit} autoCapitalize="none" />
        </View>
        <View style={{ flex: 1 }}>
          <Field ref={rateField} label={words.rate} value={rate} onChangeText={setRate} keyboardType="decimal-pad" />
        </View>
      </View>
      <Totals lines={[{ name: text.amount, amount: costOf(now) }]} />
      <Button title={text.done} disabled={!ready} onPress={keep(save)} />
      {!item && ready && <Button title={text.saveAnother} kind="link" onPress={keep(another)} />}
      {item && <Button title={words.removeItem} kind="danger" onPress={remove} />}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s } });
